export interface UserActivity {
  id: string;
  userId: string;
  type: ActivityType;
  startTime: number;
  endTime?: number;
  duration?: number;
  location?: LocationInfo;
  confidence: number;
  source: ActivitySource;
  metadata: Record<string, unknown>;
}

export enum ActivityType {
  WORKING = 'working',
  WALKING = 'walking',
  RUNNING = 'running',
  DRIVING = 'driving',
  CYCLING = 'cycling',
  STATIONARY = 'stationary',
  SLEEPING = 'sleeping',
  EATING = 'eating',
  SHOPPING = 'shopping',
  READING = 'reading',
  WATCHING = 'watching',
  LISTENING = 'listening',
  COMMUNICATING = 'communicating',
  TRAVELING = 'traveling'
}

export enum ActivitySource {
  SENSOR_INFERENCE = 'sensor_inference',
  USER_INPUT = 'user_input',
  CALENDAR_EVENT = 'calendar_event',
  APP_USAGE_PATTERN = 'app_usage_pattern',
  LOCATION_PATTERN = 'location_pattern'
}

export interface LocationInfo {
  latitude: number;
  longitude: number;
  address?: string;
  placeName?: string;
  placeType?: string;
}

export interface ActivityPattern {
  id: string;
  userId: string;
  activityType: ActivityType;
  frequency: Frequency;
  typicalTimes: TimeRange[];
  typicalLocations: LocationInfo[];
  confidence: number;
  lastUpdated: number;
}

export interface Frequency {
  daily?: number;
  weekly?: number;
  monthly?: number;
  patternType: 'daily' | 'weekly' | 'monthly' | 'irregular';
}

export interface TimeRange {
  startHour: number;
  startMinute: number;
  endHour: number;
  endMinute: number;
  daysOfWeek?: number[];
}

export interface ActivitySession {
  id: string;
  userId: string;
  activity: UserActivity;
  contextStateId: string;
  sensorDataIds: string[];
  transitions: ActivityTransition[];
}

export interface ActivityTransition {
  fromActivity: ActivityType;
  toActivity: ActivityType;
  timestamp: number;
  confidence: number;
  reason: string;
}
