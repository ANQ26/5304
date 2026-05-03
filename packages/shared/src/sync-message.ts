export interface SyncMessage {
  id: string;
  type: SyncMessageType;
  timestamp: number;
  sourceDeviceId: string;
  targetDeviceIds?: string[];
  payload: SyncPayload;
  version: number;
  checksum?: string;
}

export enum SyncMessageType {
  HANDSHAKE = 'handshake',
  HANDSHAKE_ACK = 'handshake_ack',
  STATE_UPDATE = 'state_update',
  STATE_REQUEST = 'state_request',
  STATE_RESPONSE = 'state_response',
  CONTEXT_STATE = 'context_state',
  TODO_UPDATE = 'todo_update',
  SETTINGS_UPDATE = 'settings_update',
  ACTIVITY_LOG = 'activity_log',
  HEARTBEAT = 'heartbeat',
  DISCONNECT = 'disconnect',
  ERROR = 'error',
  ACKNOWLEDGE = 'acknowledge'
}

export interface SyncPayload {
  entityType: EntityType;
  operation: SyncOperation;
  data: Record<string, unknown>;
  timestamp: number;
  syncToken: string;
}

export enum EntityType {
  CONTEXT_STATE = 'context_state',
  USER_ACTIVITY = 'user_activity',
  TODO_ITEM = 'todo_item',
  THEME_SETTINGS = 'theme_settings',
  NOTIFICATION_POLICY = 'notification_policy',
  DEVICE_INFO = 'device_info',
  INFERENCE_CONFIG = 'inference_config',
  ACTIVITY_PATTERN = 'activity_pattern'
}

export enum SyncOperation {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  UPSERT = 'upsert',
  MERGE = 'merge'
}

export interface HandshakePayload {
  deviceId: string;
  deviceName: string;
  deviceType: string;
  platform: string;
  appVersion: string;
  protocolVersion: number;
  capabilities: string[];
  publicKey?: string;
}

export interface StateUpdatePayload {
  contextState?: Record<string, unknown>;
  userActivities?: Record<string, unknown>[];
  todos?: Record<string, unknown>[];
  settings?: {
    theme?: Record<string, unknown>;
    notificationPolicy?: Record<string, unknown>;
  };
  lastSyncTime: number;
}

export interface ConflictResolution {
  id: string;
  localEntityId: string;
  remoteEntityId: string;
  entityType: EntityType;
  localTimestamp: number;
  remoteTimestamp: number;
  resolution: ResolutionType;
  resolvedBy: string;
  resolvedAt: number;
  mergedData?: Record<string, unknown>;
}

export enum ResolutionType {
  LOCAL_WINS = 'local_wins',
  REMOTE_WINS = 'remote_wins',
  MERGE = 'merge',
  USER_INTERVENTION = 'user_intervention'
}

export interface SyncSession {
  id: string;
  sessionKey: string;
  sourceDeviceId: string;
  targetDeviceId: string;
  startTime: number;
  endTime?: number;
  status: SessionStatus;
  entitiesSynced: number;
  conflictsFound: number;
  conflictsResolved: number;
  errors: SyncSessionError[];
}

export enum SessionStatus {
  INITIATING = 'initiating',
  AUTHENTICATING = 'authenticating',
  SYNCING = 'syncing',
  COMPLETED = 'completed',
  FAILED = 'failed',
  ABORTED = 'aborted'
}

export interface SyncSessionError {
  id: string;
  timestamp: number;
  errorType: SyncErrorType;
  message: string;
  entityType?: EntityType;
  operation?: SyncOperation;
  recoverable: boolean;
}

export enum SyncErrorType {
  CONNECTION_ERROR = 'connection_error',
  AUTHENTICATION_ERROR = 'authentication_error',
  VERSION_MISMATCH = 'version_mismatch',
  CONFLICT = 'conflict',
  TIMEOUT = 'timeout',
  DATA_CORRUPTION = 'data_corruption',
  STORAGE_FULL = 'storage_full'
}

export interface SyncQueueItem {
  id: string;
  message: SyncMessage;
  priority: QueuePriority;
  retryCount: number;
  maxRetries: number;
  nextRetryTime?: number;
  status: QueueItemStatus;
  error?: string;
}

export enum QueuePriority {
  CRITICAL = 'critical',
  HIGH = 'high',
  NORMAL = 'normal',
  LOW = 'low',
  BACKGROUND = 'background'
}

export enum QueueItemStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  FAILED = 'failed',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled'
}
