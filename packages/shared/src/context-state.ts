export enum ActivityState {
  FOCUS = 'focus',
  COMMUTE = 'commute',
  MEETING = 'meeting',
  RELAX = 'relax',
  SLEEP = 'sleep',
  EXERCISE = 'exercise',
  UNKNOWN = 'unknown'
}

export interface ContextState {
  id: string;
  userId: string;
  activity: ActivityState;
  confidence: number;
  startTime: number;
  endTime?: number;
  sensorContributions: SensorContribution[];
  metadata: Record<string, unknown>;
}

export interface SensorContribution {
  sensorType: string;
  weight: number;
  value: string;
}

export interface ContextHistoryEntry {
  id: string;
  state: ContextState;
  timestamp: number;
  duration?: number;
}

export interface ContextPrediction {
  predictedActivity: ActivityState;
  confidence: number;
  predictedTime: number;
  factors: string[];
}
