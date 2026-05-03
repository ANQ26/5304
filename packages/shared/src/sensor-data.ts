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
  APP_USAGE = 'app_usage',
  PEDOMETER = 'pedometer',
  HEART_RATE = 'heart_rate',
  BAROMETER = 'barometer',
  HUMIDITY = 'humidity',
  TEMPERATURE = 'temperature'
}

export const VALID_SENSOR_TYPES: readonly SensorType[] = Object.values(SensorType);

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

export interface GyroscopeData extends SensorData {
  sensorType: SensorType.GYROSCOPE;
  rawValue: {
    x: number;
    y: number;
    z: number;
  };
}

export interface MagnetometerData extends SensorData {
  sensorType: SensorType.MAGNETOMETER;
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
    horizontalAccuracy?: number;
    verticalAccuracy?: number;
  };
}

export interface WiFiData extends SensorData {
  sensorType: SensorType.WIFI;
  rawValue: {
    ssid: string;
    bssid: string;
    rssi: number;
    isConnected: boolean;
    frequency?: number;
    channel?: number;
  };
}

export interface BluetoothData extends SensorData {
  sensorType: SensorType.BLUETOOTH;
  rawValue: {
    isEnabled: boolean;
    isConnected: boolean;
    connectedDevices?: string[];
    scannedDevices?: BluetoothDeviceInfo[];
  };
}

export interface BluetoothDeviceInfo {
  name: string;
  address: string;
  rssi: number;
  type: 'classic' | 'ble' | 'dual';
}

export interface LightData extends SensorData {
  sensorType: SensorType.LIGHT;
  rawValue: {
    lux: number;
  };
}

export interface ProximityData extends SensorData {
  sensorType: SensorType.PROXIMITY;
  rawValue: {
    distance: number;
    isNear: boolean;
    maxRange?: number;
  };
}

export interface AmbientNoiseData extends SensorData {
  sensorType: SensorType.AMBIENT_NOISE;
  rawValue: {
    db: number;
    frequency?: number;
    isSilent?: boolean;
  };
}

export interface BatteryData extends SensorData {
  sensorType: SensorType.BATTERY;
  rawValue: {
    level: number;
    isCharging: boolean;
    batteryHealth?: number;
    temperature?: number;
    voltage?: number;
    plugType?: 'ac' | 'usb' | 'wireless' | 'unknown';
  };
}

export interface ScreenStateData extends SensorData {
  sensorType: SensorType.SCREEN_STATE;
  rawValue: {
    isOn: boolean;
    brightness: number;
    autoBrightnessEnabled?: boolean;
    screenTimeout?: number;
    orientation?: 'portrait' | 'landscape' | 'portrait_upside_down' | 'landscape_reverse';
  };
}

export interface AppUsageData extends SensorData {
  sensorType: SensorType.APP_USAGE;
  rawValue: {
    packageName: string;
    activityName?: string;
    duration: number;
    isForeground: boolean;
    version?: string;
    lastUsedTime?: number;
  };
}

export interface PedometerData extends SensorData {
  sensorType: SensorType.PEDOMETER;
  rawValue: {
    steps: number;
    distance?: number;
    calories?: number;
    floorsClimbed?: number;
    startDate?: number;
    endDate?: number;
  };
}

export interface HeartRateData extends SensorData {
  sensorType: SensorType.HEART_RATE;
  rawValue: {
    bpm: number;
    confidence?: number;
    measurementSource?: 'manual' | 'watch' | 'chest_strap' | 'camera';
    status?: 'normal' | 'low' | 'high';
  };
}

export interface BarometerData extends SensorData {
  sensorType: SensorType.BAROMETER;
  rawValue: {
    pressure: number;
    relativeAltitude?: number;
    trend?: 'rising' | 'falling' | 'steady';
  };
}

export interface HumidityData extends SensorData {
  sensorType: SensorType.HUMIDITY;
  rawValue: {
    relativeHumidity: number;
    absoluteHumidity?: number;
    dewPoint?: number;
  };
}

export interface TemperatureData extends SensorData {
  sensorType: SensorType.TEMPERATURE;
  rawValue: {
    celsius: number;
    fahrenheit?: number;
    location?: 'ambient' | 'body' | 'battery' | 'cpu';
  };
}

export interface SensorDataBatch {
  deviceId: string;
  timestamp: number;
  samples: SensorData[];
}

export interface SensorValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

export interface SensorRangeConstraint {
  min?: number;
  max?: number;
  unit: string;
  recommendedMin?: number;
  recommendedMax?: number;
}

export const SENSOR_CONSTRAINTS: Record<SensorType, Record<string, SensorRangeConstraint>> = {
  [SensorType.ACCELEROMETER]: {
    x: { min: -20, max: 20, unit: 'm/s²', recommendedMin: -10, recommendedMax: 10 },
    y: { min: -20, max: 20, unit: 'm/s²', recommendedMin: -10, recommendedMax: 10 },
    z: { min: -20, max: 20, unit: 'm/s²', recommendedMin: -10, recommendedMax: 10 }
  },
  [SensorType.GYROSCOPE]: {
    x: { min: -34.9, max: 34.9, unit: 'rad/s' },
    y: { min: -34.9, max: 34.9, unit: 'rad/s' },
    z: { min: -34.9, max: 34.9, unit: 'rad/s' }
  },
  [SensorType.MAGNETOMETER]: {
    x: { min: -1000, max: 1000, unit: 'μT' },
    y: { min: -1000, max: 1000, unit: 'μT' },
    z: { min: -1000, max: 1000, unit: 'μT' }
  },
  [SensorType.GPS]: {
    latitude: { min: -90, max: 90, unit: 'degrees' },
    longitude: { min: -180, max: 180, unit: 'degrees' },
    altitude: { min: -500, max: 10000, unit: 'meters' },
    speed: { min: 0, max: 340, unit: 'm/s' },
    heading: { min: 0, max: 360, unit: 'degrees' },
    horizontalAccuracy: { min: 0, max: 1000, unit: 'meters' },
    verticalAccuracy: { min: 0, max: 1000, unit: 'meters' }
  },
  [SensorType.WIFI]: {
    rssi: { min: -100, max: 0, unit: 'dBm', recommendedMin: -80, recommendedMax: 0 },
    frequency: { min: 2400, max: 5900, unit: 'MHz' },
    channel: { min: 1, max: 200, unit: 'channel' }
  },
  [SensorType.LIGHT]: {
    lux: { min: 0, max: 100000, unit: 'lux' }
  },
  [SensorType.PROXIMITY]: {
    distance: { min: 0, max: 1000, unit: 'mm' }
  },
  [SensorType.AMBIENT_NOISE]: {
    db: { min: 0, max: 140, unit: 'dB' },
    frequency: { min: 20, max: 20000, unit: 'Hz' }
  },
  [SensorType.BATTERY]: {
    level: { min: 0, max: 100, unit: '%' },
    batteryHealth: { min: 0, max: 100, unit: '%' },
    temperature: { min: -20, max: 80, unit: '°C' },
    voltage: { min: 3, max: 5, unit: 'V' }
  },
  [SensorType.SCREEN_STATE]: {
    brightness: { min: 0, max: 255, unit: 'level' },
    screenTimeout: { min: 0, max: 86400000, unit: 'ms' }
  },
  [SensorType.BLUETOOTH]: {},
  [SensorType.APP_USAGE]: {
    duration: { min: 0, max: 86400000, unit: 'ms' },
    lastUsedTime: { min: 0, max: 9999999999999, unit: 'ms' }
  },
  [SensorType.PEDOMETER]: {
    steps: { min: 0, max: 100000, unit: 'steps' },
    distance: { min: 0, max: 100000, unit: 'meters' },
    calories: { min: 0, max: 10000, unit: 'kcal' },
    floorsClimbed: { min: 0, max: 1000, unit: 'floors' }
  },
  [SensorType.HEART_RATE]: {
    bpm: { min: 20, max: 250, unit: 'bpm', recommendedMin: 40, recommendedMax: 200 },
    confidence: { min: 0, max: 100, unit: '%' }
  },
  [SensorType.BAROMETER]: {
    pressure: { min: 300, max: 1100, unit: 'hPa' },
    relativeAltitude: { min: -500, max: 10000, unit: 'meters' }
  },
  [SensorType.HUMIDITY]: {
    relativeHumidity: { min: 0, max: 100, unit: '%' },
    absoluteHumidity: { min: 0, max: 100, unit: 'g/m³' },
    dewPoint: { min: -50, max: 50, unit: '°C' }
  },
  [SensorType.TEMPERATURE]: {
    celsius: { min: -40, max: 125, unit: '°C' }
  }
};

export function isValidSensorType(type: unknown): type is SensorType {
  return typeof type === 'string' && VALID_SENSOR_TYPES.includes(type as SensorType);
}

export function isSensorData(data: unknown): data is SensorData {
  if (!data || typeof data !== 'object') return false;
  
  const d = data as Record<string, unknown>;
  
  return (
    typeof d.id === 'string' &&
    isValidSensorType(d.sensorType) &&
    typeof d.timestamp === 'number' &&
    d.timestamp > 0 &&
    typeof d.deviceId === 'string' &&
    d.deviceId.length > 0 &&
    typeof d.rawValue === 'object' &&
    d.rawValue !== null
  );
}

export function isAccelerometerData(data: unknown): data is AccelerometerData {
  if (!isSensorData(data)) return false;
  if (data.sensorType !== SensorType.ACCELEROMETER) return false;
  
  const raw = data.rawValue as Record<string, unknown>;
  return (
    typeof raw.x === 'number' &&
    typeof raw.y === 'number' &&
    typeof raw.z === 'number'
  );
}

export function isGPSData(data: unknown): data is GPSData {
  if (!isSensorData(data)) return false;
  if (data.sensorType !== SensorType.GPS) return false;
  
  const raw = data.rawValue as Record<string, unknown>;
  return (
    typeof raw.latitude === 'number' &&
    typeof raw.longitude === 'number'
  );
}

export function isWiFiData(data: unknown): data is WiFiData {
  if (!isSensorData(data)) return false;
  if (data.sensorType !== SensorType.WIFI) return false;
  
  const raw = data.rawValue as Record<string, unknown>;
  return (
    typeof raw.ssid === 'string' &&
    typeof raw.bssid === 'string' &&
    typeof raw.rssi === 'number' &&
    typeof raw.isConnected === 'boolean'
  );
}

export function isLightData(data: unknown): data is LightData {
  if (!isSensorData(data)) return false;
  if (data.sensorType !== SensorType.LIGHT) return false;
  
  const raw = data.rawValue as Record<string, unknown>;
  return typeof raw.lux === 'number';
}

export function isAmbientNoiseData(data: unknown): data is AmbientNoiseData {
  if (!isSensorData(data)) return false;
  if (data.sensorType !== SensorType.AMBIENT_NOISE) return false;
  
  const raw = data.rawValue as Record<string, unknown>;
  return typeof raw.db === 'number';
}

export function isAppUsageData(data: unknown): data is AppUsageData {
  if (!isSensorData(data)) return false;
  if (data.sensorType !== SensorType.APP_USAGE) return false;
  
  const raw = data.rawValue as Record<string, unknown>;
  return (
    typeof raw.packageName === 'string' &&
    typeof raw.duration === 'number' &&
    typeof raw.isForeground === 'boolean'
  );
}

export function isBatteryData(data: unknown): data is BatteryData {
  if (!isSensorData(data)) return false;
  if (data.sensorType !== SensorType.BATTERY) return false;
  
  const raw = data.rawValue as Record<string, unknown>;
  return (
    typeof raw.level === 'number' &&
    typeof raw.isCharging === 'boolean'
  );
}

export function isScreenStateData(data: unknown): data is ScreenStateData {
  if (!isSensorData(data)) return false;
  if (data.sensorType !== SensorType.SCREEN_STATE) return false;
  
  const raw = data.rawValue as Record<string, unknown>;
  return (
    typeof raw.isOn === 'boolean' &&
    typeof raw.brightness === 'number'
  );
}

export function isHeartRateData(data: unknown): data is HeartRateData {
  if (!isSensorData(data)) return false;
  if (data.sensorType !== SensorType.HEART_RATE) return false;
  
  const raw = data.rawValue as Record<string, unknown>;
  return typeof raw.bpm === 'number';
}

export function isPedometerData(data: unknown): data is PedometerData {
  if (!isSensorData(data)) return false;
  if (data.sensorType !== SensorType.PEDOMETER) return false;
  
  const raw = data.rawValue as Record<string, unknown>;
  return typeof raw.steps === 'number';
}

export function validateSensorData(data: unknown): SensorValidationResult {
  const result: SensorValidationResult = {
    isValid: true,
    errors: [],
    warnings: []
  };

  if (!isSensorData(data)) {
    result.isValid = false;
    result.errors.push('Invalid sensor data structure');
    return result;
  }

  if (data.timestamp > Date.now() + 60000) {
    result.isValid = false;
    result.errors.push('Timestamp cannot be in the future');
  }

  if (data.timestamp < Date.now() - 86400000 * 365) {
    result.warnings.push('Timestamp is more than 1 year old');
  }

  if (data.accuracy !== undefined && (data.accuracy < 0 || data.accuracy > 1)) {
    result.warnings.push('Accuracy should be between 0 and 1');
  }

  if (data.deviceId.length < 2) {
    result.errors.push('Device ID is too short');
  }

  const constraints = SENSOR_CONSTRAINTS[data.sensorType];
  if (constraints) {
    for (const [field, constraint] of Object.entries(constraints)) {
      const value = data.rawValue[field];
      
      if (value === undefined || value === null) continue;
      
      if (typeof value !== 'number') {
        result.isValid = false;
        result.errors.push(`Field ${field} must be a number`);
        continue;
      }

      if (constraint.min !== undefined && value < constraint.min) {
        result.isValid = false;
        result.errors.push(
          `Field ${field} (${value} ${constraint.unit}) is below minimum value ${constraint.min} ${constraint.unit}`
        );
      }

      if (constraint.max !== undefined && value > constraint.max) {
        result.isValid = false;
        result.errors.push(
          `Field ${field} (${value} ${constraint.unit}) exceeds maximum value ${constraint.max} ${constraint.unit}`
        );
      }

      if (constraint.recommendedMin !== undefined && value < constraint.recommendedMin) {
        result.warnings.push(
          `Field ${field} (${value} ${constraint.unit}) is below recommended minimum ${constraint.recommendedMin} ${constraint.unit}`
        );
      }

      if (constraint.recommendedMax !== undefined && value > constraint.recommendedMax) {
        result.warnings.push(
          `Field ${field} (${value} ${constraint.unit}) exceeds recommended maximum ${constraint.recommendedMax} ${constraint.unit}`
        );
      }
    }
  }

  return result;
}

export function sanitizeSensorData<T extends SensorData>(data: T): T {
  const sanitized = { ...data };
  
  sanitized.id = sanitized.id.trim();
  sanitized.deviceId = sanitized.deviceId.trim();
  sanitized.timestamp = Math.max(0, sanitized.timestamp);
  
  if (sanitized.accuracy !== undefined) {
    sanitized.accuracy = Math.max(0, Math.min(1, sanitized.accuracy));
  }

  const constraints = SENSOR_CONSTRAINTS[sanitized.sensorType];
  if (constraints) {
    for (const [field, constraint] of Object.entries(constraints)) {
      const value = sanitized.rawValue[field];
      
      if (typeof value === 'number') {
        let clampedValue = value;
        
        if (constraint.min !== undefined && clampedValue < constraint.min) {
          clampedValue = constraint.min;
        }
        
        if (constraint.max !== undefined && clampedValue > constraint.max) {
          clampedValue = constraint.max;
        }
        
        (sanitized.rawValue as Record<string, number>)[field] = clampedValue;
      }
    }
  }

  return sanitized;
}

export const TYPE_GUARDS: Record<SensorType, (data: unknown) => boolean> = {
  [SensorType.ACCELEROMETER]: isAccelerometerData,
  [SensorType.GYROSCOPE]: (data: unknown) => isSensorData(data) && data.sensorType === SensorType.GYROSCOPE,
  [SensorType.MAGNETOMETER]: (data: unknown) => isSensorData(data) && data.sensorType === SensorType.MAGNETOMETER,
  [SensorType.GPS]: isGPSData,
  [SensorType.WIFI]: isWiFiData,
  [SensorType.BLUETOOTH]: (data: unknown) => isSensorData(data) && data.sensorType === SensorType.BLUETOOTH,
  [SensorType.LIGHT]: isLightData,
  [SensorType.PROXIMITY]: (data: unknown) => isSensorData(data) && data.sensorType === SensorType.PROXIMITY,
  [SensorType.AMBIENT_NOISE]: isAmbientNoiseData,
  [SensorType.BATTERY]: isBatteryData,
  [SensorType.SCREEN_STATE]: isScreenStateData,
  [SensorType.APP_USAGE]: isAppUsageData,
  [SensorType.PEDOMETER]: isPedometerData,
  [SensorType.HEART_RATE]: isHeartRateData,
  [SensorType.BAROMETER]: (data: unknown) => isSensorData(data) && data.sensorType === SensorType.BAROMETER,
  [SensorType.HUMIDITY]: (data: unknown) => isSensorData(data) && data.sensorType === SensorType.HUMIDITY,
  [SensorType.TEMPERATURE]: (data: unknown) => isSensorData(data) && data.sensorType === SensorType.TEMPERATURE
};
