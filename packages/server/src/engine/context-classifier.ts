import {
  ActivityState
} from '@smart-os/shared';
import { ContextFeatures } from './context-engine';
import { createLogger } from '../utils/logger';

const logger = createLogger('ContextClassifier');

export interface ClassificationResult {
  activity: ActivityState;
  confidence: number;
  featureWeights: Record<string, number>;
}

export interface ContextModel {
  [activity: string]: ActivityModel;
}

export interface ActivityModel {
  activity: ActivityState;
  featureThresholds: Record<string, ThresholdRange>;
  timePatterns: TimePattern[];
  locationPatterns: LocationPattern[];
  priorProbability: number;
}

export interface ThresholdRange {
  min: number;
  max: number;
  weight: number;
}

export interface TimePattern {
  startHour: number;
  endHour: number;
  days: number[];
  weight: number;
}

export interface LocationPattern {
  locationType: string;
  weight: number;
}

const DEFAULT_CONTEXT_MODEL: ContextModel = {
  [ActivityState.FOCUS]: {
    activity: ActivityState.FOCUS,
    featureThresholds: {
      'motionLevel': { min: 0, max: 0.3, weight: 0.25 },
      'ambientNoise': { min: 0, max: 60, weight: 0.25 },
      'ambientLight': { min: 100, max: 10000, weight: 0.2 }
    },
    timePatterns: [
      { startHour: 9, endHour: 12, days: [1, 2, 3, 4, 5], weight: 0.15 },
      { startHour: 14, endHour: 18, days: [1, 2, 3, 4, 5], weight: 0.15 }
    ],
    locationPatterns: [
      { locationType: 'work', weight: 0.2 },
      { locationType: 'home', weight: 0.1 }
    ],
    priorProbability: 0.3
  },
  [ActivityState.COMMUTE]: {
    activity: ActivityState.COMMUTE,
    featureThresholds: {
      'motionLevel': { min: 0.3, max: 1.0, weight: 0.35 },
      'ambientNoise': { min: 50, max: 90, weight: 0.2 }
    },
    timePatterns: [
      { startHour: 6, endHour: 9, days: [1, 2, 3, 4, 5], weight: 0.25 },
      { startHour: 17, endHour: 20, days: [1, 2, 3, 4, 5], weight: 0.2 }
    ],
    locationPatterns: [
      { locationType: 'commuting', weight: 0.3 }
    ],
    priorProbability: 0.15
  },
  [ActivityState.MEETING]: {
    activity: ActivityState.MEETING,
    featureThresholds: {
      'motionLevel': { min: 0, max: 0.4, weight: 0.2 },
      'ambientNoise': { min: 40, max: 75, weight: 0.25 }
    },
    timePatterns: [
      { startHour: 9, endHour: 18, days: [1, 2, 3, 4, 5], weight: 0.3 }
    ],
    locationPatterns: [
      { locationType: 'work', weight: 0.25 }
    ],
    priorProbability: 0.15
  },
  [ActivityState.RELAX]: {
    activity: ActivityState.RELAX,
    featureThresholds: {
      'motionLevel': { min: 0, max: 0.5, weight: 0.2 },
      'ambientNoise': { min: 0, max: 55, weight: 0.25 },
      'ambientLight': { min: 50, max: 500, weight: 0.2 }
    },
    timePatterns: [
      { startHour: 18, endHour: 23, days: [0, 1, 2, 3, 4, 5, 6], weight: 0.2 },
      { startHour: 0, endHour: 23, days: [0, 6], weight: 0.15 }
    ],
    locationPatterns: [
      { locationType: 'home', weight: 0.25 }
    ],
    priorProbability: 0.2
  },
  [ActivityState.SLEEP]: {
    activity: ActivityState.SLEEP,
    featureThresholds: {
      'motionLevel': { min: 0, max: 0.1, weight: 0.25 },
      'ambientNoise': { min: 0, max: 40, weight: 0.2 },
      'ambientLight': { min: 0, max: 50, weight: 0.25 }
    },
    timePatterns: [
      { startHour: 22, endHour: 7, days: [0, 1, 2, 3, 4, 5, 6], weight: 0.3 }
    ],
    locationPatterns: [
      { locationType: 'home', weight: 0.1 }
    ],
    priorProbability: 0.15
  },
  [ActivityState.EXERCISE]: {
    activity: ActivityState.EXERCISE,
    featureThresholds: {
      'motionLevel': { min: 0.5, max: 2.0, weight: 0.35 },
      'ambientNoise': { min: 40, max: 80, weight: 0.15 }
    },
    timePatterns: [
      { startHour: 6, endHour: 9, days: [0, 1, 2, 3, 4, 5, 6], weight: 0.2 },
      { startHour: 17, endHour: 21, days: [0, 1, 2, 3, 4, 5, 6], weight: 0.2 }
    ],
    locationPatterns: [
      { locationType: 'outdoor', weight: 0.1 },
      { locationType: 'home', weight: 0.1 }
    ],
    priorProbability: 0.05
  }
};

export class ContextClassifier {
  private model: ContextModel;

  constructor(model?: Partial<ContextModel>) {
    this.model = { ...DEFAULT_CONTEXT_MODEL, ...model };
  }

  classify(features: ContextFeatures): ClassificationResult {
    const scores: Record<string, number> = {};
    const featureWeights: Record<string, number> = {};
    let totalWeight = 0;

    for (const [activity, activityModel] of Object.entries(this.model)) {
      let score = activityModel.priorProbability;
      let matchedFeatures = 0;
      const activityWeights: Record<string, number> = {};

      for (const [feature, threshold] of Object.entries(activityModel.featureThresholds)) {
        const featureValue = this.getFeatureValue(features, feature);
        
        if (featureValue !== null) {
          const match = this.isInRange(featureValue, threshold);
          if (match) {
            score += threshold.weight;
            matchedFeatures++;
            activityWeights[feature] = threshold.weight;
          }
        }
      }

      const timeMatch = this.matchTimePattern(
        features.timeOfDay,
        features.dayOfWeek,
        activityModel.timePatterns
      );
      if (timeMatch.matched) {
        score += timeMatch.weight;
        activityWeights['timePattern'] = timeMatch.weight;
      }

      const locationMatch = this.matchLocationPattern(
        features.locationType,
        activityModel.locationPatterns
      );
      if (locationMatch.matched) {
        score += locationMatch.weight;
        activityWeights['locationPattern'] = locationMatch.weight;
      }

      if (matchedFeatures > 0 || timeMatch.matched || locationMatch.matched) {
        scores[activity] = score;
        totalWeight += score;
        
        for (const [f, w] of Object.entries(activityWeights)) {
          featureWeights[f] = Math.max(featureWeights[f] || 0, w);
        }
      }
    }

    const scoreEntries = Object.entries(scores);
    if (scoreEntries.length === 0) {
      logger.debug('No matching context found, returning UNKNOWN');
      return {
        activity: ActivityState.UNKNOWN,
        confidence: 0.0,
        featureWeights: {}
      };
    }

    let maxActivity = ActivityState.UNKNOWN;
    let maxScore = 0;

    for (const [activity, score] of scoreEntries) {
      if (score > maxScore) {
        maxScore = score;
        maxActivity = activity as ActivityState;
      }
    }

    const confidence = totalWeight > 0 ? maxScore / totalWeight : 0;

    logger.debug(`Classified context: ${maxActivity} with confidence: ${confidence.toFixed(2)}`);

    return {
      activity: maxActivity,
      confidence: Math.min(1.0, Math.max(0.0, confidence)),
      featureWeights
    };
  }

  private getFeatureValue(features: ContextFeatures, featureName: string): number | null {
    const featureMap: Record<string, keyof ContextFeatures> = {
      'motionLevel': 'motionLevel',
      'ambientLight': 'ambientLight',
      'ambientNoise': 'ambientNoise'
    };

    const key = featureMap[featureName];
    if (key && typeof features[key] === 'number') {
      return features[key] as number;
    }

    return null;
  }

  private isInRange(value: number, threshold: ThresholdRange): boolean {
    return value >= threshold.min && value <= threshold.max;
  }

  private matchTimePattern(
    timeOfDay: string,
    dayOfWeek: number,
    patterns: TimePattern[]
  ): { matched: boolean; weight: number } {
    const currentHour = new Date().getHours();

    for (const pattern of patterns) {
      const hourMatch = currentHour >= pattern.startHour && currentHour < pattern.endHour;
      const dayMatch = pattern.days.length === 0 || pattern.days.includes(dayOfWeek);

      if (hourMatch && dayMatch) {
        return { matched: true, weight: pattern.weight };
      }
    }

    return { matched: false, weight: 0 };
  }

  private matchLocationPattern(
    locationType: string,
    patterns: LocationPattern[]
  ): { matched: boolean; weight: number } {
    for (const pattern of patterns) {
      if (pattern.locationType === locationType || 
          (pattern.locationType === 'outdoor' && locationType === 'commuting')) {
        return { matched: true, weight: pattern.weight };
      }
    }

    return { matched: false, weight: 0 };
  }

  updateModel(newModel: Partial<ContextModel>): void {
    this.model = { ...this.model, ...newModel };
    logger.info('Context classification model updated');
  }

  getModel(): ContextModel {
    return { ...this.model };
  }

  updatePriorProbabilities(history: { activity: string; count: number }[]): void {
    const totalCount = history.reduce((sum, item) => sum + item.count, 0);
    
    if (totalCount === 0) return;

    for (const item of history) {
      const model = this.model[item.activity];
      if (model) {
        model.priorProbability = item.count / totalCount;
      }
    }

    logger.info('Prior probabilities updated from historical data');
  }
}
