import { v4 as uuidv4 } from 'uuid';
import {
  ContextState,
  ActivityState,
  SensorContribution,
  ContextHistoryEntry,
  ContextPrediction,
  SensorType
} from '@smart-os/shared';
import { SensorDataManager, AggregatedSensorData } from '../sensors/sensor-manager';
import { createLogger } from '../utils/logger';
import { ActivityInferrer } from './activity-inferrer';
import { ContextClassifier } from './context-classifier';

const logger = createLogger('ContextEngine');

export interface ContextEngineConfig {
  confidenceThreshold: number;
  stateTransitionThreshold: number;
  historySize: number;
  sensorWeights: Record<SensorType, number>;
}

const DEFAULT_CONFIG: ContextEngineConfig = {
  confidenceThreshold: 0.6,
  stateTransitionThreshold: 0.7,
  historySize: 100,
  sensorWeights: {
    [SensorType.ACCELEROMETER]: 0.25,
    [SensorType.GYROSCOPE]: 0.15,
    [SensorType.MAGNETOMETER]: 0.1,
    [SensorType.GPS]: 0.2,
    [SensorType.WIFI]: 0.1,
    [SensorType.BLUETOOTH]: 0.05,
    [SensorType.LIGHT]: 0.05,
    [SensorType.PROXIMITY]: 0.02,
    [SensorType.AMBIENT_NOISE]: 0.05,
    [SensorType.BATTERY]: 0.01,
    [SensorType.SCREEN_STATE]: 0.01,
    [SensorType.APP_USAGE]: 0.06
  }
};

export class ContextEngine {
  private currentState: ContextState;
  private history: ContextHistoryEntry[] = [];
  private config: ContextEngineConfig;
  private sensorManager: SensorDataManager;
  private activityInferrer: ActivityInferrer;
  private contextClassifier: ContextClassifier;
  private lastUpdateTime: number = 0;
  private stateChangeListeners: Set<(state: ContextState) => void> = new Set();

  constructor(sensorManager: SensorDataManager, config?: Partial<ContextEngineConfig>) {
    this.sensorManager = sensorManager;
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.activityInferrer = new ActivityInferrer();
    this.contextClassifier = new ContextClassifier();
    
    this.currentState = this.createInitialState();
    
    logger.info('Context Engine initialized');
  }

  private createInitialState(): ContextState {
    return {
      id: uuidv4(),
      userId: 'default',
      activity: ActivityState.UNKNOWN,
      confidence: 0.0,
      startTime: Date.now(),
      sensorContributions: [],
      metadata: { initialized: true }
    };
  }

  getCurrentState(): ContextState {
    return { ...this.currentState };
  }

  getHistory(): ContextHistoryEntry[] {
    return [...this.history];
  }

  async updateContext(): Promise<ContextState> {
    const now = Date.now();
    const windowMs = 60000;

    logger.debug('Updating context state...');

    const sensorDataMap = new Map<SensorType, AggregatedSensorData | null>();
    
    for (const sensorType of Object.values(SensorType)) {
      const aggregated = this.sensorManager.getAggregatedData(sensorType, windowMs);
      sensorDataMap.set(sensorType, aggregated);
    }

    const activityResult = this.activityInferrer.inferActivity(sensorDataMap);
    const contextFeatures = this.extractContextFeatures(sensorDataMap);
    const classification = this.contextClassifier.classify(contextFeatures);

    const finalActivity = this.resolveActivity(
      activityResult.activity,
      classification.activity
    );

    const finalConfidence = this.calculateCombinedConfidence(
      activityResult.confidence,
      classification.confidence,
      activityResult.contributions
    );

    const shouldTransition = this.shouldTransitionState(
      this.currentState.activity,
      finalActivity,
      finalConfidence
    );

    if (shouldTransition) {
      const newState = this.createNewState(finalActivity, finalConfidence, activityResult.contributions);
      
      this.addToHistory(this.currentState);
      
      this.currentState = newState;
      this.lastUpdateTime = now;
      
      logger.info(`Context state changed: ${this.currentState.activity} (confidence: ${finalConfidence.toFixed(2)})`);
      
      this.notifyStateChange(newState);
    } else {
      this.currentState.confidence = Math.max(this.currentState.confidence, finalConfidence);
      logger.debug(`Context state remains: ${this.currentState.activity}`);
    }

    return { ...this.currentState };
  }

  private resolveActivity(
    inferredActivity: ActivityState,
    classifiedActivity: ActivityState
  ): ActivityState {
    if (inferredActivity === ActivityState.UNKNOWN) {
      return classifiedActivity;
    }
    if (classifiedActivity === ActivityState.UNKNOWN) {
      return inferredActivity;
    }
    
    if (inferredActivity === classifiedActivity) {
      return inferredActivity;
    }

    const inferredWeight = this.config.sensorWeights[SensorType.ACCELEROMETER] || 0.25;
    const classifiedWeight = 0.5;

    return inferredWeight > classifiedWeight ? inferredActivity : classifiedActivity;
  }

  private calculateCombinedConfidence(
    inferrerConfidence: number,
    classifierConfidence: number,
    contributions: SensorContribution[]
  ): number {
    if (contributions.length === 0) {
      return Math.max(inferrerConfidence, classifierConfidence);
    }

    const weightedSum = contributions.reduce((sum, contrib) => {
      const weight = this.config.sensorWeights[contrib.sensorType as SensorType] || 0.1;
      return sum + (contrib.weight * weight);
    }, 0);

    const totalWeight = contributions.reduce((sum, contrib) => {
      return sum + (this.config.sensorWeights[contrib.sensorType as SensorType] || 0.1);
    }, 0);

    const sensorConfidence = totalWeight > 0 ? weightedSum / totalWeight : 0;

    const combined = (
      inferrerConfidence * 0.4 +
      classifierConfidence * 0.3 +
      sensorConfidence * 0.3
    );

    return Math.min(1.0, Math.max(0.0, combined));
  }

  private shouldTransitionState(
    currentActivity: ActivityState,
    newActivity: ActivityState,
    newConfidence: number
  ): boolean {
    if (currentActivity === newActivity) {
      return false;
    }

    if (currentActivity === ActivityState.UNKNOWN) {
      return newConfidence >= this.config.confidenceThreshold;
    }

    return newConfidence >= this.config.stateTransitionThreshold;
  }

  private createNewState(
    activity: ActivityState,
    confidence: number,
    contributions: SensorContribution[]
  ): ContextState {
    return {
      id: uuidv4(),
      userId: this.currentState.userId,
      activity,
      confidence,
      startTime: Date.now(),
      sensorContributions: contributions,
      metadata: {
        previousState: this.currentState.activity,
        transitionTime: Date.now() - this.currentState.startTime
      }
    };
  }

  private addToHistory(state: ContextState): void {
    const historyEntry: ContextHistoryEntry = {
      id: uuidv4(),
      state: { ...state, endTime: Date.now() },
      timestamp: Date.now(),
      duration: Date.now() - state.startTime
    };

    this.history.push(historyEntry);

    if (this.history.length > this.config.historySize) {
      this.history.shift();
    }
  }

  private extractContextFeatures(sensorDataMap: Map<SensorType, AggregatedSensorData | null>): ContextFeatures {
    const features: ContextFeatures = {
      timeOfDay: this.getTimeOfDay(),
      dayOfWeek: new Date().getDay(),
      motionLevel: 0,
      locationType: 'unknown',
      ambientLight: 0,
      ambientNoise: 0,
      screenActive: false,
      appUsagePattern: []
    };

    const accelerometerData = sensorDataMap.get(SensorType.ACCELEROMETER);
    if (accelerometerData?.statistics?.fields) {
      const zStats = accelerometerData.statistics.fields['z'];
      if (zStats) {
        features.motionLevel = Math.abs(zStats.mean) / 9.8;
      }
    }

    const lightData = sensorDataMap.get(SensorType.LIGHT);
    if (lightData?.statistics?.fields) {
      const luxStats = lightData.statistics.fields['lux'];
      if (luxStats) {
        features.ambientLight = luxStats.mean;
      }
    }

    const noiseData = sensorDataMap.get(SensorType.AMBIENT_NOISE);
    if (noiseData?.statistics?.fields) {
      const dbStats = noiseData.statistics.fields['db'];
      if (dbStats) {
        features.ambientNoise = dbStats.mean;
      }
    }

    const gpsData = sensorDataMap.get(SensorType.GPS);
    if (gpsData) {
      features.locationType = this.inferLocationType(gpsData);
    }

    const wifiData = sensorDataMap.get(SensorType.WIFI);
    if (wifiData) {
      const wifiSamples = wifiData.samples;
      if (wifiSamples.length > 0) {
        const lastWifi = wifiSamples[wifiSamples.length - 1];
        if (lastWifi?.rawValue['ssid']) {
          const ssid = String(lastWifi.rawValue['ssid']);
          features.locationType = this.inferLocationTypeFromWiFi(ssid);
        }
      }
    }

    return features;
  }

  private getTimeOfDay(): 'morning' | 'afternoon' | 'evening' | 'night' {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return 'morning';
    if (hour >= 12 && hour < 18) return 'afternoon';
    if (hour >= 18 && hour < 22) return 'evening';
    return 'night';
  }

  private inferLocationType(gpsData: AggregatedSensorData): string {
    const samples = gpsData.samples;
    if (samples.length < 2) return 'unknown';

    let totalSpeed = 0;
    let speedCount = 0;

    for (const sample of samples) {
      if (sample.rawValue['speed'] !== undefined && sample.rawValue['speed'] !== null) {
        totalSpeed += Number(sample.rawValue['speed']);
        speedCount++;
      }
    }

    if (speedCount > 0) {
      const avgSpeed = totalSpeed / speedCount;
      
      if (avgSpeed > 20) return 'commuting';
      if (avgSpeed > 5) return 'walking';
    }

    return 'stationary';
  }

  private inferLocationTypeFromWiFi(ssid: string): string {
    const homeKeywords = ['home', 'Home', '我的', '家里'];
    const workKeywords = ['office', 'work', '公司', '办公'];
    
    if (homeKeywords.some(keyword => ssid.includes(keyword))) {
      return 'home';
    }
    if (workKeywords.some(keyword => ssid.includes(keyword))) {
      return 'work';
    }
    
    return 'unknown';
  }

  predictNextContext(timeHorizonMs: number): ContextPrediction {
    const recentStates = this.history.slice(-10);
    recentStates.push({
      id: uuidv4(),
      state: this.currentState,
      timestamp: Date.now()
    });

    const stateTransitions = this.analyzeTransitions(recentStates);
    const currentActivity = this.currentState.activity;
    const timeOfDay = this.getTimeOfDay();

    const predictedActivity = this.predictActivityFromPatterns(
      currentActivity,
      stateTransitions,
      timeOfDay
    );

    const confidence = this.calculatePredictionConfidence(
      predictedActivity,
      stateTransitions
    );

    return {
      predictedActivity,
      confidence,
      predictedTime: Date.now() + timeHorizonMs,
      factors: ['time_of_day', 'recent_patterns', 'current_state']
    };
  }

  private analyzeTransitions(history: ContextHistoryEntry[]): Map<string, Map<string, number>> {
    const transitions = new Map<string, Map<string, number>>();

    for (let i = 0; i < history.length - 1; i++) {
      const fromState = history[i]?.state.activity;
      const toState = history[i + 1]?.state.activity;
      
      if (fromState && toState) {
        if (!transitions.has(fromState)) {
          transitions.set(fromState, new Map());
        }
        const toMap = transitions.get(fromState)!;
        toMap.set(toState, (toMap.get(toState) || 0) + 1);
      }
    }

    return transitions;
  }

  private predictActivityFromPatterns(
    currentActivity: ActivityState,
    transitions: Map<string, Map<string, number>>,
    timeOfDay: string
  ): ActivityState {
    const currentTransitions = transitions.get(currentActivity);
    
    if (currentTransitions && currentTransitions.size > 0) {
      let maxCount = 0;
      let mostLikely: ActivityState = currentActivity;
      
      for (const [activity, count] of currentTransitions.entries()) {
        if (count > maxCount) {
          maxCount = count;
          mostLikely = activity as ActivityState;
        }
      }
      
      return mostLikely;
    }

    return this.getDefaultPrediction(timeOfDay);
  }

  private getDefaultPrediction(timeOfDay: string): ActivityState {
    switch (timeOfDay) {
      case 'morning':
        return ActivityState.COMMUTE;
      case 'afternoon':
        return ActivityState.FOCUS;
      case 'evening':
        return ActivityState.RELAX;
      case 'night':
        return ActivityState.SLEEP;
      default:
        return ActivityState.UNKNOWN;
    }
  }

  private calculatePredictionConfidence(
    predictedActivity: ActivityState,
    transitions: Map<string, Map<string, number>>
  ): number {
    let totalTransitions = 0;
    for (const [, toMap] of transitions.entries()) {
      for (const count of toMap.values()) {
        totalTransitions += count;
      }
    }

    if (totalTransitions < 5) {
      return 0.5;
    }

    return 0.7;
  }

  onStateChange(callback: (state: ContextState) => void): () => void {
    this.stateChangeListeners.add(callback);
    return () => {
      this.stateChangeListeners.delete(callback);
    };
  }

  private notifyStateChange(newState: ContextState): void {
    this.stateChangeListeners.forEach(callback => {
      try {
        callback(newState);
      } catch (error) {
        logger.error('Error in state change listener', error);
      }
    });
  }

  getConfig(): ContextEngineConfig {
    return { ...this.config };
  }

  updateConfig(config: Partial<ContextEngineConfig>): void {
    this.config = { ...this.config, ...config };
    logger.info('Context Engine config updated');
  }
}

export interface ContextFeatures {
  timeOfDay: 'morning' | 'afternoon' | 'evening' | 'night';
  dayOfWeek: number;
  motionLevel: number;
  locationType: string;
  ambientLight: number;
  ambientNoise: number;
  screenActive: boolean;
  appUsagePattern: string[];
}
