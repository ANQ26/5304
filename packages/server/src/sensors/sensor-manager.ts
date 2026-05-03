import { v4 as uuidv4 } from 'uuid';
import { SensorData, SensorType, SensorDataBatch } from '@smart-os/shared';
import { createLogger } from '../utils/logger';

const logger = createLogger('SensorManager');

interface SensorDataStore {
  [sensorType: string]: SensorData[];
}

interface SensorDataWindow {
  startTime: number;
  endTime: number;
  samples: SensorData[];
}

export class SensorDataManager {
  private dataStore: SensorDataStore = {};
  private dataWindows: Map<string, SensorDataWindow> = new Map();
  private subscribers: Map<string, Set<(data: SensorData) => void>> = new Map();
  private maxSamplesPerSensor: number = 1000;
  private windowDurationMs: number = 60000;

  constructor() {
    this.initializeDataStore();
  }

  private initializeDataStore(): void {
    Object.values(SensorType).forEach(type => {
      this.dataStore[type] = [];
      this.subscribers.set(type, new Set());
    });
  }

  async ingestSensorData(data: SensorData): Promise<void> {
    const sensorType = data.sensorType;
    
    if (!this.dataStore[sensorType]) {
      logger.warn(`Unknown sensor type: ${sensorType}`);
      return;
    }

    const sensorData = {
      ...data,
      id: data.id || uuidv4(),
      timestamp: data.timestamp || Date.now()
    };

    this.dataStore[sensorType].push(sensorData);

    if (this.dataStore[sensorType].length > this.maxSamplesPerSensor) {
      this.dataStore[sensorType].shift();
    }

    this.notifySubscribers(sensorType, sensorData);
    this.updateDataWindow(sensorType, sensorData);

    logger.debug(`Ingested sensor data: ${sensorType} (${sensorData.id})`);
  }

  async ingestBatch(batch: SensorDataBatch): Promise<void> {
    for (const sample of batch.samples) {
      await this.ingestSensorData({
        ...sample,
        deviceId: batch.deviceId,
        timestamp: sample.timestamp || batch.timestamp
      });
    }
    logger.info(`Ingested batch of ${batch.samples.length} samples from device ${batch.deviceId}`);
  }

  getSensorData(sensorType: SensorType, limit?: number): SensorData[] {
    const data = this.dataStore[sensorType] || [];
    if (limit) {
      return data.slice(-limit);
    }
    return [...data];
  }

  getSensorDataByTimeRange(
    sensorType: SensorType,
    startTime: number,
    endTime: number
  ): SensorData[] {
    const data = this.dataStore[sensorType] || [];
    return data.filter(sample => 
      sample.timestamp >= startTime && sample.timestamp <= endTime
    );
  }

  getRecentSensorData(sensorType: SensorType, durationMs: number): SensorData[] {
    const now = Date.now();
    return this.getSensorDataByTimeRange(sensorType, now - durationMs, now);
  }

  getAggregatedData(sensorType: SensorType, durationMs: number): AggregatedSensorData | null {
    const data = this.getRecentSensorData(sensorType, durationMs);
    
    if (data.length === 0) {
      return null;
    }

    const timestamps = data.map(d => d.timestamp);
    const startTime = Math.min(...timestamps);
    const endTime = Math.max(...timestamps);

    return {
      sensorType,
      sampleCount: data.length,
      startTime,
      endTime,
      durationMs: endTime - startTime,
      samples: data,
      statistics: this.calculateStatistics(sensorType, data)
    };
  }

  private calculateStatistics(sensorType: SensorType, data: SensorData[]): SensorStatistics {
    const stats: SensorStatistics = {
      count: data.length,
      startTime: Math.min(...data.map(d => d.timestamp)),
      endTime: Math.max(...data.map(d => d.timestamp))
    };

    const numericFields = this.extractNumericFields(data);
    
    for (const field of Object.keys(numericFields)) {
      const values = numericFields[field]!;
      stats.fields = stats.fields || {};
      stats.fields[field] = {
        min: Math.min(...values),
        max: Math.max(...values),
        mean: values.reduce((a, b) => a + b, 0) / values.length,
        median: this.calculateMedian(values),
        stdDev: this.calculateStdDev(values)
      };
    }

    return stats;
  }

  private extractNumericFields(data: SensorData[]): Record<string, number[]> {
    const fields: Record<string, number[]> = {};
    
    for (const sample of data) {
      for (const [key, value] of Object.entries(sample.rawValue)) {
        if (typeof value === 'number') {
          if (!fields[key]) {
            fields[key] = [];
          }
          fields[key].push(value);
        }
      }
    }
    
    return fields;
  }

  private calculateMedian(values: number[]): number {
    const sorted = [...values].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    
    if (sorted.length % 2 === 0) {
      return (sorted[mid - 1]! + sorted[mid]!) / 2;
    }
    return sorted[mid]!;
  }

  private calculateStdDev(values: number[]): number {
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const squaredDiffs = values.map(v => Math.pow(v - mean, 2));
    const avgSquaredDiff = squaredDiffs.reduce((a, b) => a + b, 0) / values.length;
    return Math.sqrt(avgSquaredDiff);
  }

  subscribe(sensorType: SensorType, callback: (data: SensorData) => void): () => void {
    const subscribers = this.subscribers.get(sensorType);
    if (subscribers) {
      subscribers.add(callback);
    }
    return () => {
      const subs = this.subscribers.get(sensorType);
      if (subs) {
        subs.delete(callback);
      }
    };
  }

  private notifySubscribers(sensorType: SensorType, data: SensorData): void {
    const subscribers = this.subscribers.get(sensorType);
    if (subscribers) {
      subscribers.forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          logger.error(`Error in subscriber callback for ${sensorType}`, error);
        }
      });
    }
  }

  private updateDataWindow(sensorType: SensorType, data: SensorData): void {
    const windowId = `${sensorType}-${Math.floor(data.timestamp / this.windowDurationMs)}`;
    const window = this.dataWindows.get(windowId);
    
    if (!window) {
      this.dataWindows.set(windowId, {
        startTime: Math.floor(data.timestamp / this.windowDurationMs) * this.windowDurationMs,
        endTime: (Math.floor(data.timestamp / this.windowDurationMs) + 1) * this.windowDurationMs,
        samples: [data]
      });
    } else {
      window.samples.push(data);
    }

    const now = Date.now();
    for (const [id, w] of this.dataWindows.entries()) {
      if (w.endTime < now - this.windowDurationMs * 5) {
        this.dataWindows.delete(id);
      }
    }
  }

  clearOldData(olderThanMs: number): void {
    const cutoff = Date.now() - olderThanMs;
    
    for (const sensorType of Object.keys(this.dataStore)) {
      this.dataStore[sensorType] = this.dataStore[sensorType].filter(
        sample => sample.timestamp >= cutoff
      );
    }
    
    logger.info(`Cleared sensor data older than ${olderThanMs}ms`);
  }
}

export interface AggregatedSensorData {
  sensorType: SensorType;
  sampleCount: number;
  startTime: number;
  endTime: number;
  durationMs: number;
  samples: SensorData[];
  statistics: SensorStatistics;
}

export interface SensorStatistics {
  count: number;
  startTime: number;
  endTime: number;
  fields?: Record<string, FieldStatistics>;
}

export interface FieldStatistics {
  min: number;
  max: number;
  mean: number;
  median: number;
  stdDev: number;
}
