import {
  ActivityState,
  SensorContribution,
  SensorType
} from '@smart-os/shared';
import { AggregatedSensorData } from '../sensors/sensor-manager';
import { createLogger } from '../utils/logger';

const logger = createLogger('ActivityInferrer');

export interface InferenceResult {
  activity: ActivityState;
  confidence: number;
  contributions: SensorContribution[];
}

export interface ActivityRules {
  [activity: string]: ActivityRule;
}

export interface ActivityRule {
  conditions: SensorCondition[];
  weight: number;
  requiredConditions: number;
}

export interface SensorCondition {
  sensorType: SensorType;
  field: string;
  operator: 'gt' | 'lt' | 'gte' | 'lte' | 'eq' | 'between';
  value: number | [number, number];
  weight: number;
}

const DEFAULT_ACTIVITY_RULES: ActivityRules = {
  [ActivityState.FOCUS]: {
    conditions: [
      {
        sensorType: SensorType.ACCELEROMETER,
        field: 'z',
        operator: 'between',
        value: [8.5, 10.5],
        weight: 0.3
      },
      {
        sensorType: SensorType.AMBIENT_NOISE,
        field: 'db',
        operator: 'lt',
        value: 60,
        weight: 0.25
      },
      {
        sensorType: SensorType.APP_USAGE,
        field: 'isForeground',
        operator: 'eq',
        value: 1,
        weight: 0.25
      },
      {
        sensorType: SensorType.LIGHT,
        field: 'lux',
        operator: 'gte',
        value: 100,
        weight: 0.2
      }
    ],
    weight: 1.0,
    requiredConditions: 2
  },
  [ActivityState.COMMUTE]: {
    conditions: [
      {
        sensorType: SensorType.GPS,
        field: 'speed',
        operator: 'gt',
        value: 5,
        weight: 0.35
      },
      {
        sensorType: SensorType.ACCELEROMETER,
        field: 'x',
        operator: 'between',
        value: [-2, 2],
        weight: 0.15
      },
      {
        sensorType: SensorType.WIFI,
        field: 'rssi',
        operator: 'lt',
        value: -60,
        weight: 0.15
      },
      {
        sensorType: SensorType.BLUETOOTH,
        field: 'isConnected',
        operator: 'eq',
        value: 1,
        weight: 0.2
      },
      {
        sensorType: SensorType.SCREEN_STATE,
        field: 'isOn',
        operator: 'lt',
        value: 1,
        weight: 0.15
      }
    ],
    weight: 1.0,
    requiredConditions: 2
  },
  [ActivityState.MEETING]: {
    conditions: [
      {
        sensorType: SensorType.AMBIENT_NOISE,
        field: 'db',
        operator: 'between',
        value: [40, 75],
        weight: 0.3
      },
      {
        sensorType: SensorType.ACCELEROMETER,
        field: 'z',
        operator: 'between',
        value: [8.5, 10.5],
        weight: 0.2
      },
      {
        sensorType: SensorType.WIFI,
        field: 'ssid',
        operator: 'eq',
        value: 'work',
        weight: 0.25
      },
      {
        sensorType: SensorType.APP_USAGE,
        field: 'packageName',
        operator: 'eq',
        value: 'meeting_app',
        weight: 0.25
      }
    ],
    weight: 1.0,
    requiredConditions: 2
  },
  [ActivityState.RELAX]: {
    conditions: [
      {
        sensorType: SensorType.LIGHT,
        field: 'lux',
        operator: 'lt',
        value: 500,
        weight: 0.2
      },
      {
        sensorType: SensorType.AMBIENT_NOISE,
        field: 'db',
        operator: 'lt',
        value: 50,
        weight: 0.25
      },
      {
        sensorType: SensorType.ACCELEROMETER,
        field: 'z',
        operator: 'between',
        value: [8.5, 10.5],
        weight: 0.2
      },
      {
        sensorType: SensorType.APP_USAGE,
        field: 'isForeground',
        operator: 'eq',
        value: 1,
        weight: 0.2
      },
      {
        sensorType: SensorType.WIFI,
        field: 'ssid',
        operator: 'eq',
        value: 'home',
        weight: 0.15
      }
    ],
    weight: 1.0,
    requiredConditions: 2
  },
  [ActivityState.SLEEP]: {
    conditions: [
      {
        sensorType: SensorType.LIGHT,
        field: 'lux',
        operator: 'lt',
        value: 50,
        weight: 0.3
      },
      {
        sensorType: SensorType.ACCELEROMETER,
        field: 'z',
        operator: 'between',
        value: [8.5, 10.5],
        weight: 0.2
      },
      {
        sensorType: SensorType.ACCELEROMETER,
        field: 'motion_variance',
        operator: 'lt',
        value: 0.5,
        weight: 0.25
      },
      {
        sensorType: SensorType.SCREEN_STATE,
        field: 'isOn',
        operator: 'eq',
        value: 0,
        weight: 0.25
      }
    ],
    weight: 1.0,
    requiredConditions: 2
  },
  [ActivityState.EXERCISE]: {
    conditions: [
      {
        sensorType: SensorType.ACCELEROMETER,
        field: 'motion_variance',
        operator: 'gt',
        value: 2.0,
        weight: 0.35
      },
      {
        sensorType: SensorType.GPS,
        field: 'speed',
        operator: 'gt',
        value: 2,
        weight: 0.25
      },
      {
        sensorType: SensorType.ACCELEROMETER,
        field: 'z',
        operator: 'between',
        value: [6, 12],
        weight: 0.2
      },
      {
        sensorType: SensorType.ACCELEROMETER,
        field: 'x',
        operator: 'between',
        value: [-5, 5],
        weight: 0.2
      }
    ],
    weight: 1.0,
    requiredConditions: 2
  }
};

export class ActivityInferrer {
  private rules: ActivityRules;

  constructor(rules?: Partial<ActivityRules>) {
    this.rules = { ...DEFAULT_ACTIVITY_RULES, ...rules };
  }

  inferActivity(sensorDataMap: Map<SensorType, AggregatedSensorData | null>): InferenceResult {
    const contributions: SensorContribution[] = [];
    const activityScores: Map<ActivityState, number> = new Map();
    let totalWeight = 0;

    for (const [activity, rule] of Object.entries(this.rules)) {
      let matchedConditions = 0;
      let activityScore = 0;

      for (const condition of rule.conditions) {
        const sensorData = sensorDataMap.get(condition.sensorType);
        
        if (!sensorData?.statistics?.fields) {
          continue;
        }

        const fieldStats = sensorData.statistics.fields[condition.field];
        if (!fieldStats) {
          continue;
        }

        const value = fieldStats.mean;
        const isMatch = this.evaluateCondition(value, condition);

        if (isMatch) {
          matchedConditions++;
          activityScore += condition.weight;
          
          contributions.push({
            sensorType: condition.sensorType,
            weight: condition.weight,
            value: `${value}`
          });
        }
      }

      if (matchedConditions >= rule.requiredConditions) {
        const normalizedScore = activityScore * rule.weight;
        activityScores.set(activity as ActivityState, normalizedScore);
        totalWeight += normalizedScore;
      }
    }

    if (activityScores.size === 0) {
      return {
        activity: ActivityState.UNKNOWN,
        confidence: 0.0,
        contributions: []
      };
    }

    let maxActivity = ActivityState.UNKNOWN;
    let maxScore = 0;

    for (const [activity, score] of activityScores.entries()) {
      if (score > maxScore) {
        maxScore = score;
        maxActivity = activity;
      }
    }

    const confidence = totalWeight > 0 ? maxScore / totalWeight : 0;

    logger.debug(`Inferred activity: ${maxActivity} with confidence: ${confidence.toFixed(2)}`);

    return {
      activity: maxActivity,
      confidence: Math.min(1.0, Math.max(0.0, confidence)),
      contributions: this.deduplicateContributions(contributions)
    };
  }

  private evaluateCondition(value: number, condition: SensorCondition): boolean {
    const { operator } = condition;
    const conditionValue = condition.value;

    switch (operator) {
      case 'gt':
        return value > (conditionValue as number);
      case 'lt':
        return value < (conditionValue as number);
      case 'gte':
        return value >= (conditionValue as number);
      case 'lte':
        return value <= (conditionValue as number);
      case 'eq':
        return Math.abs(value - (conditionValue as number)) < 0.001;
      case 'between':
        const [min, max] = conditionValue as [number, number];
        return value >= min && value <= max;
      default:
        return false;
    }
  }

  private deduplicateContributions(contributions: SensorContribution[]): SensorContribution[] {
    const seen = new Map<string, SensorContribution>();
    
    for (const contrib of contributions) {
      const existing = seen.get(contrib.sensorType);
      if (!existing || contrib.weight > existing.weight) {
        seen.set(contrib.sensorType, contrib);
      }
    }

    return Array.from(seen.values());
  }

  updateRules(newRules: Partial<ActivityRules>): void {
    this.rules = { ...this.rules, ...newRules };
    logger.info('Activity inference rules updated');
  }

  getRules(): ActivityRules {
    return { ...this.rules };
  }

  calculateMotionVariance(accelerometerData: AggregatedSensorData): number {
    if (!accelerometerData.statistics?.fields) {
      return 0;
    }

    const xStats = accelerometerData.statistics.fields['x'];
    const yStats = accelerometerData.statistics.fields['y'];
    const zStats = accelerometerData.statistics.fields['z'];

    if (!xStats || !yStats || !zStats) {
      return 0;
    }

    return (xStats.stdDev + yStats.stdDev + zStats.stdDev) / 3;
  }
}
