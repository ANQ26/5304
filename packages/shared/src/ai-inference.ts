export interface LocalInferenceConfig {
  id: string;
  userId: string;
  modelPath: string;
  modelType: ModelType;
  modelVersion: string;
  quantization: QuantizationLevel;
  hardwareAcceleration: HardwareAcceleration;
  threadCount: number;
  batchSize: number;
  lastLoaded?: number;
}

export enum ModelType {
  ACTIVITY_CLASSIFICATION = 'activity_classification',
  CONTEXT_PREDICTION = 'context_prediction',
  TODO_EXTRACTION = 'todo_extraction',
  SPEECH_RECOGNITION = 'speech_recognition',
  ANOMALY_DETECTION = 'anomaly_detection',
  BEHAVIOR_PATTERN = 'behavior_pattern'
}

export enum QuantizationLevel {
  NONE = 'none',
  INT8 = 'int8',
  UINT8 = 'uint8',
  INT16 = 'int16',
  FLOAT16 = 'float16'
}

export enum HardwareAcceleration {
  NONE = 'none',
  CPU = 'cpu',
  GPU = 'gpu',
  NNAPI = 'nnapi',
  CORE_ML = 'core_ml'
}

export interface InferenceRequest {
  id: string;
  modelType: ModelType;
  inputData: Record<string, unknown>;
  parameters: InferenceParameters;
  timestamp: number;
  priority: InferencePriority;
}

export interface InferenceParameters {
  confidenceThreshold?: number;
  maxResults?: number;
  temperature?: number;
  topK?: number;
  topP?: number;
  additionalOptions?: Record<string, unknown>;
}

export enum InferencePriority {
  HIGH = 'high',
  NORMAL = 'normal',
  LOW = 'low',
  BACKGROUND = 'background'
}

export interface InferenceResult {
  requestId: string;
  modelType: ModelType;
  success: boolean;
  predictions: Prediction[];
  processingTime: number;
  modelVersion: string;
  timestamp: number;
  error?: InferenceError;
}

export interface Prediction {
  label: string;
  confidence: number;
  index: number;
  metadata?: Record<string, unknown>;
}

export interface InferenceError {
  code: InferenceErrorCode;
  message: string;
  details?: Record<string, unknown>;
}

export enum InferenceErrorCode {
  MODEL_NOT_LOADED = 'model_not_loaded',
  INVALID_INPUT = 'invalid_input',
  INFERENCE_FAILED = 'inference_failed',
  HARDWARE_ERROR = 'hardware_error',
  TIMEOUT = 'timeout',
  OUT_OF_MEMORY = 'out_of_memory'
}

export interface InferenceMetrics {
  modelType: ModelType;
  totalRequests: number;
  successfulRequests: number;
  failedRequests: number;
  averageProcessingTime: number;
  p95ProcessingTime: number;
  p99ProcessingTime: number;
  memoryUsagePeak: number;
  lastUpdated: number;
}

export interface ModelUpdateInfo {
  modelType: ModelType;
  currentVersion: string;
  availableVersion: string;
  downloadUrl?: string;
  fileSize: number;
  checksum: string;
  releaseNotes: string;
  isCritical: boolean;
}

export interface LocalDataCollectionPolicy {
  enabled: boolean;
  dataRetentionDays: number;
  collectSensorData: boolean;
  collectAppUsage: boolean;
  collectLocation: boolean;
  anonymizeData: boolean;
  dataEncryption: boolean;
  maxStorageSizeMB: number;
}
