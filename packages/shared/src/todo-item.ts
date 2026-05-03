export interface TodoItem {
  id: string;
  userId: string;
  title: string;
  description?: string;
  status: TodoStatus;
  priority: Priority;
  createdAt: number;
  updatedAt: number;
  dueDate?: number;
  reminderTime?: number;
  completedAt?: number;
  source: TodoSource;
  sourceMetadata?: SourceMetadata;
  tags: string[];
  contextRequirements?: ContextRequirement[];
  estimatedDuration?: number;
  locationRequirement?: LocationInfo;
}

export enum TodoStatus {
  PENDING = 'pending',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
  DEFERRED = 'deferred'
}

export enum Priority {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  URGENT = 'urgent'
}

export enum TodoSource {
  USER_INPUT = 'user_input',
  EMAIL = 'email',
  MESSAGE = 'message',
  CALENDAR = 'calendar',
  NOTE = 'note',
  DOCUMENT = 'document',
  AI_EXTRACTION = 'ai_extraction',
  VOICE_COMMAND = 'voice_command'
}

export interface SourceMetadata {
  sourceId: string;
  sourceType: TodoSource;
  extractionConfidence?: number;
  originalText?: string;
  extractionMethod?: string;
}

export interface ContextRequirement {
  activityState?: string;
  timeOfDay?: TimeOfDayRange;
  locationType?: string;
  deviceAvailability?: string[];
}

export interface TimeOfDayRange {
  startHour: number;
  endHour: number;
}

export interface TodoSuggestion {
  id: string;
  todo: TodoItem;
  suggestedTime: number;
  reason: string;
  confidence: number;
  contextMatchScore: number;
}

export interface TodoBatch {
  todos: TodoItem[];
  timestamp: number;
  source: TodoSource;
  extractionMetadata?: {
    model: string;
    processingTime: number;
    totalExtracted: number;
  };
}
