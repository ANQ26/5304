export interface DeviceInfo {
  id: string;
  userId: string;
  deviceId: string;
  deviceName: string;
  deviceType: DeviceType;
  platform: Platform;
  platformVersion: string;
  appVersion: string;
  lastSeen: number;
  isOnline: boolean;
  capabilities: DeviceCapabilities;
  syncStatus: SyncStatus;
}

export enum DeviceType {
  PHONE = 'phone',
  TABLET = 'tablet',
  WATCH = 'watch',
  LAPTOP = 'laptop',
  DESKTOP = 'desktop',
  IOT_DEVICE = 'iot_device'
}

export enum Platform {
  ANDROID = 'android',
  IOS = 'ios',
  WINDOWS = 'windows',
  MACOS = 'macos',
  LINUX = 'linux',
  WEB = 'web'
}

export interface DeviceCapabilities {
  hasAccelerometer: boolean;
  hasGyroscope: boolean;
  hasGPS: boolean;
  hasBluetooth: boolean;
  hasWiFi: boolean;
  hasLightSensor: boolean;
  hasProximitySensor: boolean;
  hasMicrophone: boolean;
  hasCamera: boolean;
  supportsBackgroundProcessing: boolean;
  supportedSensors: string[];
}

export enum SyncStatus {
  SYNCED = 'synced',
  PENDING = 'pending',
  ERROR = 'error',
  DISCONNECTED = 'disconnected'
}

export interface DeviceSyncState {
  deviceId: string;
  lastSyncTime: number;
  lastSuccessfulSync?: number;
  pendingOperations: PendingOperation[];
  syncErrors: SyncError[];
  currentStatus: SyncStatus;
}

export interface PendingOperation {
  id: string;
  type: OperationType;
  entityType: string;
  entityId: string;
  timestamp: number;
  retryCount: number;
  data?: Record<string, unknown>;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  SYNC = 'sync'
}

export interface SyncError {
  id: string;
  operationId: string;
  errorCode: string;
  errorMessage: string;
  timestamp: number;
  recoverable: boolean;
}

export interface LocalNetworkDevice {
  deviceId: string;
  deviceName: string;
  ipAddress: string;
  port: number;
  lastDiscovered: number;
  connectionStatus: ConnectionStatus;
}

export enum ConnectionStatus {
  AVAILABLE = 'available',
  CONNECTED = 'connected',
  UNAVAILABLE = 'unavailable',
  AUTHENTICATING = 'authenticating'
}
