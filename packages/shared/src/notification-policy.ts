export interface NotificationPolicy {
  id: string;
  userId: string;
  globalSettings: GlobalNotificationSettings;
  contextRules: ContextRule[];
  appRules: AppRule[];
  lastUpdated: number;
}

export interface GlobalNotificationSettings {
  doNotDisturb: boolean;
  priorityMode: PriorityMode;
  allowCalls: boolean;
  allowMessages: boolean;
  allowReminders: boolean;
  allowEvents: boolean;
  repeatCallers: boolean;
  showOnLockScreen: boolean;
  hideSensitiveContent: boolean;
}

export enum PriorityMode {
  ALL = 'all',
  PRIORITY_ONLY = 'priority_only',
  ALARMS_ONLY = 'alarms_only',
  TOTAL_SILENCE = 'total_silence'
}

export interface ContextRule {
  id: string;
  name: string;
  contextState: string;
  enabled: boolean;
  priority: number;
  settings: Partial<GlobalNotificationSettings>;
  conditions?: RuleCondition[];
  startTime?: string;
  endTime?: string;
  daysOfWeek?: number[];
}

export interface AppRule {
  id: string;
  appId: string;
  appName: string;
  enabled: boolean;
  priority: AppPriority;
  overrideDnd: boolean;
  showBadge: boolean;
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  peekEnabled: boolean;
  contextOverrides?: AppContextOverride[];
}

export enum AppPriority {
  LOW = 'low',
  NORMAL = 'normal',
  HIGH = 'high',
  URGENT = 'urgent'
}

export interface AppContextOverride {
  contextState: string;
  settings: Partial<AppRule>;
}

export interface RuleCondition {
  type: ConditionType;
  operator: ConditionOperator;
  value: string | number | boolean;
}

export enum ConditionType {
  TIME_OF_DAY = 'time_of_day',
  BATTERY_LEVEL = 'battery_level',
  LOCATION_TYPE = 'location_type',
  AMBIENT_NOISE = 'ambient_noise',
  CALENDAR_EVENT = 'calendar_event'
}

export enum ConditionOperator {
  EQUALS = 'equals',
  NOT_EQUALS = 'not_equals',
  GREATER_THAN = 'greater_than',
  LESS_THAN = 'less_than',
  GREATER_THAN_OR_EQUAL = 'greater_than_or_equal',
  LESS_THAN_OR_EQUAL = 'less_than_or_equal',
  BETWEEN = 'between'
}

export interface QueuedNotification {
  id: string;
  notificationId: string;
  appId: string;
  title: string;
  content: string;
  timestamp: number;
  priority: AppPriority;
  contextState: string;
  deliveryPolicy: DeliveryPolicy;
  scheduledDeliveryTime?: number;
}

export enum DeliveryPolicy {
  IMMEDIATE = 'immediate',
  DELAY_UNTIL_CONTEXT_CHANGE = 'delay_until_context_change',
  DELAY_UNTIL_SPECIFIC_TIME = 'delay_until_specific_time',
  DROP = 'drop'
}

export interface NotificationSuppressionLog {
  id: string;
  notificationId: string;
  appId: string;
  suppressedAt: number;
  reason: SuppressionReason;
  contextState: string;
  deliveredLater?: boolean;
  deliveredAt?: number;
}

export enum SuppressionReason {
  DO_NOT_DISTURB = 'do_not_disturb',
  CONTEXT_RULE = 'context_rule',
  APP_RULE = 'app_rule',
  LOW_PRIORITY = 'low_priority',
  SENSITIVE_CONTENT = 'sensitive_content'
}
