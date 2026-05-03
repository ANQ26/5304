export enum SensorType {
  ACCELEROMETER = 'accelerometer',
  GYROSCOPE = 'gyroscope',
  MAGNETOMETER = 'magnetometer',
  GPS = 'gps',
  WIFI = 'wifi',
  BLUETOOTH = 'bluetooth',
  LIGHT = 'light',
  PROXIMITY = 'proximity',
  AMBIENT_NOISE = 'ambient_noise',
  BATTERY = 'battery',
  SCREEN_STATE = 'screen_state',
  APP_USAGE = 'app_usage'
}

export interface SensorData {
  id: string;
  sensorType: SensorType;
  timestamp: number;
  deviceId: string;
  rawValue: Record<string, number | string | boolean>;
  processedValue?: unknown;
  accuracy?: number;
}

export interface AccelerometerData extends SensorData {
  sensorType: SensorType.ACCELEROMETER;
  rawValue: {
    x: number;
    y: number;
    z: number;
  };
}

export interface GPSData extends SensorData {
  sensorType: SensorType.GPS;
  rawValue: {
    latitude: number;
    longitude: number;
    altitude?: number;
    speed?: number;
    heading?: number;
  };
}

export interface WiFiData extends SensorData {
  sensorType: SensorType.WIFI;
  rawValue: {
    ssid: string;
    bssid: string;
    rssi: number;
    isConnected: boolean;
  };
}

export interface LightData extends SensorData {
  sensorType: SensorType.LIGHT;
  rawValue: {
    lux: number;
  };
}

export interface AmbientNoiseData extends SensorData {
  sensorType: SensorType.AMBIENT_NOISE;
  rawValue: {
    db: number;
    frequency?: number;
  };
}

export interface AppUsageData extends SensorData {
  sensorType: SensorType.APP_USAGE;
  rawValue: {
    packageName: string;
    activityName?: string;
    duration: number;
    isForeground: boolean;
  };
}

export interface SensorDataBatch {
  deviceId: string;
  timestamp: number;
  samples: SensorData[];
}
