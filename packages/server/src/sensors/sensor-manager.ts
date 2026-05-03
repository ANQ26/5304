import { v4 as uuidv4 } from 'uuid';
import {
  SensorData,
  SensorType,
  SensorDataBatch,
  validateSensorData,
  sanitizeSensorData,
  isSensorData,
  SensorValidationResult,
  SENSOR_CONSTRAINTS
} from '@smart-os/shared';
import { createLogger } from '../utils/logger';

const logger = createLogger('SensorManager');

export interface SensorDataWindow {
  startTime: number;
  endTime: number;
  samples: SensorData[];
  sampleCount: number;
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
  validCount: number;
  invalidCount: number;
  outliersRemoved: number;
}

export interface SensorManagerConfig {
  maxSamplesPerSensor: number;
  windowDurationMs: number;
  maxWindowsPerSensor: number;
  enablePersistence: boolean;
  persistencePath?: string;
  maxMemoryUsageMB: number;
  subscriberTimeoutMs: number;
  maxSubscribersPerSensor: number;
  enableValidation: boolean;
  enableSanitization: boolean;
  outlierDetectionThreshold: number;
  autoCleanupIntervalMs: number;
}

const DEFAULT_CONFIG: SensorManagerConfig = {
  maxSamplesPerSensor: 10000,
  windowDurationMs: 60000,
  maxWindowsPerSensor: 60,
  enablePersistence: false,
  maxMemoryUsageMB: 100,
  subscriberTimeoutMs: 30000,
  maxSubscribersPerSensor: 100,
  enableValidation: true,
  enableSanitization: true,
  outlierDetectionThreshold: 3.0,
  autoCleanupIntervalMs: 300000
};

export class SubscriptionFuse {
  private isOpen: boolean = true;
  private failureCount: number = 0;
  private lastFailureTime?: number;
  private readonly maxFailures: number;
  private readonly resetTimeoutMs: number;
  private readonly onTrip?: () => void;

  constructor(maxFailures: number = 5, resetTimeoutMs: number = 60000, onTrip?: () => void) {
    this.maxFailures = maxFailures;
    this.resetTimeoutMs = resetTimeoutMs;
    this.onTrip = onTrip;
  }

  canProcess(): boolean {
    if (!this.isOpen) {
      this.checkReset();
    }
    return this.isOpen;
  }

  recordSuccess(): void {
    this.failureCount = 0;
    this.lastFailureTime = undefined;
  }

  recordFailure(): void {
    this.failureCount++;
    this.lastFailureTime = Date.now();

    if (this.failureCount >= this.maxFailures) {
      this.trip();
    }
  }

  private trip(): void {
    this.isOpen = false;
    logger.warn(`Subscription fuse tripped after ${this.failureCount} failures`);
    if (this.onTrip) {
      try {
        this.onTrip();
      } catch (error) {
        logger.error('Error in fuse trip callback', error);
      }
    }
  }

  private checkReset(): void {
    if (this.lastFailureTime && Date.now() - this.lastFailureTime >= this.resetTimeoutMs) {
      this.reset();
    }
  }

  reset(): void {
    this.isOpen = true;
    this.failureCount = 0;
    this.lastFailureTime = undefined;
    logger.info('Subscription fuse reset');
  }

  getStatus(): { isOpen: boolean; failureCount: number } {
    return { isOpen: this.isOpen, failureCount: this.failureCount };
  }
}

export class AsyncLock {
  private isLocked: boolean = false;
  private queue: Array<() => void> = [];
  private readonly maxQueueSize: number;
  private readonly timeoutMs: number;

  constructor(maxQueueSize: number = 1000, timeoutMs: number = 10000) {
    this.maxQueueSize = maxQueueSize;
    this.timeoutMs = timeoutMs;
  }

  async acquire(): Promise<boolean> {
    if (!this.isLocked) {
      this.isLocked = true;
      return true;
    }

    if (this.queue.length >= this.maxQueueSize) {
      logger.error('Lock queue overflow, rejecting acquire request');
      return false;
    }

    return new Promise<boolean>((resolve) => {
      const timeoutId = setTimeout(() => {
        const index = this.queue.indexOf(resolve);
        if (index > -1) {
          this.queue.splice(index, 1);
        }
        logger.warn('Lock acquisition timed out');
        resolve(false);
      }, this.timeoutMs);

      this.queue.push(() => {
        clearTimeout(timeoutId);
        resolve(true);
      });
    });
  }

  release(): void {
    if (this.queue.length > 0) {
      const next = this.queue.shift();
      if (next) {
        next();
      }
    } else {
      this.isLocked = false;
    }
  }

  async withLock<T>(fn: () => Promise<T>): Promise<T | null> {
    const acquired = await this.acquire();
    if (!acquired) {
      return null;
    }

    try {
      return await fn();
    } finally {
      this.release();
    }
  }

  getQueueSize(): number {
    return this.queue.length;
  }

  isAcquired(): boolean {
    return this.isLocked;
  }
}

interface SubscriberInfo {
  callback: (data: SensorData) => void;
  fuse: SubscriptionFuse;
  registeredAt: number;
  lastCallTime?: number;
  errorCount: number;
}

export class SensorDataManager {
  private dataStore: Map<SensorType, SensorData[]>;
  private dataWindows: Map<string, SensorDataWindow>;
  private subscribers: Map<SensorType, Map<string, SubscriberInfo>>;
  private locks: Map<SensorType, AsyncLock>;
  private globalLock: AsyncLock;
  private config: SensorManagerConfig;
  private cleanupInterval?: NodeJS.Timeout;
  private totalSamplesIngested: number = 0;
  private totalValidationErrors: number = 0;
  private totalSanitizations: number = 0;
  private isInitialized: boolean = false;

  constructor(config?: Partial<SensorManagerConfig>) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.dataStore = new Map();
    this.dataWindows = new Map();
    this.subscribers = new Map();
    this.locks = new Map();
    this.globalLock = new AsyncLock(10000, 30000);

    this.initializeDataStore();
    this.startAutoCleanup();
    this.isInitialized = true;

    logger.info('SensorDataManager initialized with config', this.config);
  }

  private initializeDataStore(): void {
    for (const sensorType of Object.values(SensorType)) {
      this.dataStore.set(sensorType, []);
      this.subscribers.set(sensorType, new Map());
      this.locks.set(sensorType, new AsyncLock(1000, 5000));
    }
  }

  private startAutoCleanup(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
    }

    this.cleanupInterval = setInterval(() => {
      this.performAutoCleanup().catch(error => {
        logger.error('Error in auto cleanup', error);
      });
    }, this.config.autoCleanupIntervalMs);

    logger.debug(`Auto cleanup scheduled every ${this.config.autoCleanupIntervalMs}ms`);
  }

  private async performAutoCleanup(): Promise<void> {
    const acquired = await this.globalLock.acquire();
    if (!acquired) {
      logger.warn('Could not acquire global lock for cleanup');
      return;
    }

    try {
      const now = Date.now();
      const cutoffTime = now - this.config.windowDurationMs * this.config.maxWindowsPerSensor;
      
      let windowsRemoved = 0;
      const keysToRemove: string[] = [];

      for (const [key, window] of this.dataWindows.entries()) {
        if (window.endTime < cutoffTime) {
          keysToRemove.push(key);
          windowsRemoved++;
        }
      }

      for (const key of keysToRemove) {
        this.dataWindows.delete(key);
      }

      this.cleanupTimedOutSubscribers();

      if (windowsRemoved > 0) {
        logger.debug(`Auto cleanup removed ${windowsRemoved} expired windows`);
      }
    } finally {
      this.globalLock.release();
    }
  }

  private cleanupTimedOutSubscribers(): void {
    const now = Date.now();
    let subscribersRemoved = 0;

    for (const [sensorType, subs] of this.subscribers.entries()) {
      const idsToRemove: string[] = [];

      for (const [id, info] of subs.entries()) {
        const lastActivity = info.lastCallTime || info.registeredAt;
        if (now - lastActivity > this.config.subscriberTimeoutMs) {
          idsToRemove.push(id);
        }
      }

      for (const id of idsToRemove) {
        subs.delete(id);
        subscribersRemoved++;
      }
    }

    if (subscribersRemoved > 0) {
      logger.debug(`Cleanup removed ${subscribersRemoved} timed-out subscribers`);
    }
  }

  async ingestSensorData(data: unknown): Promise<boolean> {
    if (!this.isInitialized) {
      logger.error('SensorDataManager not initialized');
      return false;
    }

    let sensorData: SensorData;

    if (this.config.enableValidation) {
      const validation = validateSensorData(data);
      
      if (!validation.isValid) {
        this.totalValidationErrors++;
        logger.error('Invalid sensor data rejected', {
          errors: validation.errors,
          warnings: validation.warnings
        });
        return false;
      }

      if (validation.warnings.length > 0) {
        logger.warn('Sensor data has warnings', { warnings: validation.warnings });
      }

      if (!isSensorData(data)) {
        this.totalValidationErrors++;
        logger.error('Data failed type guard check');
        return false;
      }

      sensorData = data;
    } else {
      if (!isSensorData(data)) {
        logger.error('Invalid sensor data structure');
        return false;
      }
      sensorData = data;
    }

    if (this.config.enableSanitization) {
      const sanitized = sanitizeSensorData(sensorData);
      if (JSON.stringify(sanitized) !== JSON.stringify(sensorData)) {
        this.totalSanitizations++;
        logger.debug('Sensor data was sanitized', { original: sensorData, sanitized });
      }
      sensorData = sanitized;
    }

    sensorData = {
      ...sensorData,
      id: sensorData.id || uuidv4(),
      timestamp: sensorData.timestamp || Date.now()
    };

    const sensorType = sensorData.sensorType;
    const lock = this.locks.get(sensorType);
    
    if (!lock) {
      logger.error(`No lock found for sensor type: ${sensorType}`);
      return false;
    }

    const acquired = await lock.acquire();
    if (!acquired) {
      logger.error(`Could not acquire lock for sensor type: ${sensorType}`);
      return false;
    }

    try {
      const store = this.dataStore.get(sensorType);
      if (!store) {
        logger.error(`No data store for sensor type: ${sensorType}`);
        return false;
      }

      store.push(sensorData);

      while (store.length > this.config.maxSamplesPerSensor) {
        store.shift();
      }

      this.totalSamplesIngested++;

      this.updateDataWindow(sensorType, sensorData);

      await this.notifySubscribers(sensorType, sensorData);

      logger.debug(`Ingested sensor data: ${sensorType} (${sensorData.id})`);

      return true;
    } catch (error) {
      logger.error(`Error ingesting sensor data for ${sensorType}`, error);
      return false;
    } finally {
      lock.release();
    }
  }

  async ingestBatch(batch: SensorDataBatch): Promise<IngestBatchResult> {
    const result: IngestBatchResult = {
      total: batch.samples.length,
      successful: 0,
      failed: 0,
      errors: []
    };

    for (let i = 0; i < batch.samples.length; i++) {
      const sample = batch.samples[i];
      const enrichedSample = {
        ...sample,
        deviceId: sample.deviceId || batch.deviceId,
        timestamp: sample.timestamp || batch.timestamp
      };

      const success = await this.ingestSensorData(enrichedSample);
      
      if (success) {
        result.successful++;
      } else {
        result.failed++;
        result.errors.push({
          index: i,
          sampleId: enrichedSample.id || `sample-${i}`,
          error: 'Ingestion failed'
        });
      }
    }

    logger.info(
      `Batch ingestion complete: ${result.successful} successful, ${result.failed} failed`
    );

    return result;
  }

  private updateDataWindow(sensorType: SensorType, data: SensorData): void {
    const windowKey = this.getWindowKey(sensorType, data.timestamp);
    let window = this.dataWindows.get(windowKey);

    if (!window) {
      const windowStart = Math.floor(data.timestamp / this.config.windowDurationMs) * this.config.windowDurationMs;
      window = {
        startTime: windowStart,
        endTime: windowStart + this.config.windowDurationMs,
        samples: [],
        sampleCount: 0
      };
      this.dataWindows.set(windowKey, window);
    }

    window.samples.push(data);
    window.sampleCount++;
  }

  private getWindowKey(sensorType: SensorType, timestamp: number): string {
    const windowIndex = Math.floor(timestamp / this.config.windowDurationMs);
    return `${sensorType}-${windowIndex}`;
  }

  private async notifySubscribers(sensorType: SensorType, data: SensorData): Promise<void> {
    const subs = this.subscribers.get(sensorType);
    if (!subs || subs.size === 0) {
      return;
    }

    const idsToRemove: string[] = [];

    for (const [id, info] of subs.entries()) {
      if (!info.fuse.canProcess()) {
        continue;
      }

      try {
        info.callback(data);
        info.lastCallTime = Date.now();
        info.fuse.recordSuccess();
      } catch (error) {
        info.errorCount++;
        info.fuse.recordFailure();
        logger.error(`Error in subscriber callback for ${sensorType}`, error);

        if (!info.fuse.getStatus().isOpen) {
          idsToRemove.push(id);
          logger.warn(`Subscriber ${id} tripped fuse and will be removed`);
        }
      }
    }

    for (const id of idsToRemove) {
      subs.delete(id);
    }
  }

  getSensorData(sensorType: SensorType, limit?: number): SensorData[] {
    const data = this.dataStore.get(sensorType) || [];
    
    if (limit) {
      return [...data.slice(-limit)];
    }
    
    return [...data];
  }

  getSensorDataByTimeRange(
    sensorType: SensorType,
    startTime: number,
    endTime: number
  ): SensorData[] {
    const data = this.dataStore.get(sensorType) || [];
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
      const fieldStats = this.calculateFieldStatistics(values, sensorType, field);
      
      stats.fields = stats.fields || {};
      stats.fields[field] = fieldStats;
    }

    return stats;
  }

  private extractNumericFields(data: SensorData[]): Record<string, number[]> {
    const fields: Record<string, number[]> = {};
    
    for (const sample of data) {
      for (const [key, value] of Object.entries(sample.rawValue)) {
        if (typeof value === 'number' && Number.isFinite(value)) {
          if (!fields[key]) {
            fields[key] = [];
          }
          fields[key].push(value);
        }
      }
    }
    
    return fields;
  }

  private calculateFieldStatistics(
    values: number[],
    sensorType: SensorType,
    field: string
  ): FieldStatistics {
    const constraints = SENSOR_CONSTRAINTS[sensorType];
    const constraint = constraints?.[field];

    let filteredValues = values.filter(v => Number.isFinite(v) && !Number.isNaN(v));
    const invalidCount = values.length - filteredValues.length;

    if (constraint) {
      filteredValues = filteredValues.filter(v => {
        const inRange = (
          (constraint.min === undefined || v >= constraint.min) &&
          (constraint.max === undefined || v <= constraint.max)
        );
        return inRange;
      });
    }

    const outliersRemoved = this.removeOutliers(filteredValues);

    if (filteredValues.length === 0) {
      return {
        min: 0,
        max: 0,
        mean: 0,
        median: 0,
        stdDev: 0,
        validCount: 0,
        invalidCount,
        outliersRemoved
      };
    }

    const sorted = [...filteredValues].sort((a, b) => a - b);
    const min = sorted[0]!;
    const max = sorted[sorted.length - 1]!;
    const mean = filteredValues.reduce((a, b) => a + b, 0) / filteredValues.length;
    const median = this.calculateMedian(filteredValues);
    const stdDev = this.calculateStdDev(filteredValues, mean);

    return {
      min,
      max,
      mean,
      median,
      stdDev,
      validCount: filteredValues.length,
      invalidCount,
      outliersRemoved
    };
  }

  private removeOutliers(values: number[]): number {
    if (values.length < 4) {
      return 0;
    }

    const sorted = [...values].sort((a, b) => a - b);
    const q1 = this.calculateQuartile(sorted, 0.25);
    const q3 = this.calculateQuartile(sorted, 0.75);
    const iqr = q3 - q1;
    const lowerBound = q1 - this.config.outlierDetectionThreshold * iqr;
    const upperBound = q3 + this.config.outlierDetectionThreshold * iqr;

    const originalLength = values.length;
    const filtered = values.filter(v => v >= lowerBound && v <= upperBound);
    const outliersRemoved = originalLength - filtered.length;

    if (outliersRemoved > 0) {
      logger.debug(`Removed ${outliersRemoved} outliers from dataset`);
      values.length = 0;
      values.push(...filtered);
    }

    return outliersRemoved;
  }

  private calculateQuartile(sorted: number[], quartile: number): number {
    const pos = (sorted.length - 1) * quartile;
    const base = Math.floor(pos);
    const rest = pos - base;

    if (sorted[base + 1] !== undefined) {
      return sorted[base]! + rest * (sorted[base + 1]! - sorted[base]!);
    }
    return sorted[base]!;
  }

  private calculateMedian(values: number[]): number {
    const sorted = [...values].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    
    if (sorted.length % 2 === 0) {
      return (sorted[mid - 1]! + sorted[mid]!) / 2;
    }
    return sorted[mid]!;
  }

  private calculateStdDev(values: number[], mean: number): number {
    const squaredDiffs = values.map(v => Math.pow(v - mean, 2));
    const avgSquaredDiff = squaredDiffs.reduce((a, b) => a + b, 0) / values.length;
    return Math.sqrt(avgSquaredDiff);
  }

  subscribe(
    sensorType: SensorType,
    callback: (data: SensorData) => void,
    options?: SubscriptionOptions
  ): () => void {
    const subs = this.subscribers.get(sensorType);
    if (!subs) {
      logger.error(`No subscribers map for sensor type: ${sensorType}`);
      return () => {};
    }

    if (subs.size >= this.config.maxSubscribersPerSensor) {
      logger.error(`Max subscribers reached for ${sensorType}`);
      return () => {};
    }

    const id = uuidv4();
    const fuse = new SubscriptionFuse(
      options?.maxFailures || 5,
      options?.resetTimeoutMs || 60000
    );

    subs.set(id, {
      callback,
      fuse,
      registeredAt: Date.now(),
      errorCount: 0
    });

    logger.debug(`Subscribed to ${sensorType} with id ${id}`);

    return () => {
      const currentSubs = this.subscribers.get(sensorType);
      if (currentSubs) {
        currentSubs.delete(id);
        logger.debug(`Unsubscribed from ${sensorType}, id ${id}`);
      }
    };
  }

  getSubscriberCount(sensorType: SensorType): number {
    const subs = this.subscribers.get(sensorType);
    return subs ? subs.size : 0;
  }

  getStats(): ManagerStats {
    let totalSubscribers = 0;
    let totalSamples = 0;

    for (const subs of this.subscribers.values()) {
      totalSubscribers += subs.size;
    }

    for (const data of this.dataStore.values()) {
      totalSamples += data.length;
    }

    return {
      totalSamplesIngested: this.totalSamplesIngested,
      currentSampleCount: totalSamples,
      totalWindows: this.dataWindows.size,
      totalSubscribers,
      totalValidationErrors: this.totalValidationErrors,
      totalSanitizations: this.totalSanitizations,
      config: { ...this.config }
    };
  }

  async clearOldData(olderThanMs: number): Promise<number> {
    const acquired = await this.globalLock.acquire();
    if (!acquired) {
      logger.error('Could not acquire global lock for clearing old data');
      return 0;
    }

    try {
      const cutoff = Date.now() - olderThanMs;
      let totalRemoved = 0;

      for (const [sensorType, store] of this.dataStore.entries()) {
        const originalLength = store.length;
        const filtered = store.filter(sample => sample.timestamp >= cutoff);
        store.length = 0;
        store.push(...filtered);
        totalRemoved += originalLength - filtered.length;
      }

      const windowCutoff = cutoff;
      const windowsToRemove: string[] = [];
      
      for (const [key, window] of this.dataWindows.entries()) {
        if (window.endTime < windowCutoff) {
          windowsToRemove.push(key);
        }
      }

      for (const key of windowsToRemove) {
        this.dataWindows.delete(key);
      }

      logger.info(`Cleared ${totalRemoved} old samples and ${windowsToRemove.length} old windows`);
      return totalRemoved + windowsToRemove.length;
    } finally {
      this.globalLock.release();
    }
  }

  async shutdown(): Promise<void> {
    logger.info('Shutting down SensorDataManager...');

    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = undefined;
    }

    this.subscribers.clear();
    this.isInitialized = false;

    logger.info('SensorDataManager shutdown complete');
  }

  updateConfig(newConfig: Partial<SensorManagerConfig>): void {
    const oldConfig = { ...this.config };
    this.config = { ...this.config, ...newConfig };

    if (newConfig.autoCleanupIntervalMs && newConfig.autoCleanupIntervalMs !== oldConfig.autoCleanupIntervalMs) {
      this.startAutoCleanup();
    }

    logger.info('SensorDataManager config updated', { old: oldConfig, new: this.config });
  }

  getConfig(): SensorManagerConfig {
    return { ...this.config };
  }
}

export interface IngestBatchResult {
  total: number;
  successful: number;
  failed: number;
  errors: Array<{
    index: number;
    sampleId: string;
    error: string;
  }>;
}

export interface SubscriptionOptions {
  maxFailures?: number;
  resetTimeoutMs?: number;
}

export interface ManagerStats {
  totalSamplesIngested: number;
  currentSampleCount: number;
  totalWindows: number;
  totalSubscribers: number;
  totalValidationErrors: number;
  totalSanitizations: number;
  config: SensorManagerConfig;
}
