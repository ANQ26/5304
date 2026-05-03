export interface ThemeSettings {
  id: string;
  userId: string;
  currentTheme: Theme;
  autoTheme: boolean;
  contextBasedTheme: boolean;
  themeMappings: ThemeMapping[];
  brightness: number;
  fontSize: FontSize;
  highContrast: boolean;
  reduceMotion: boolean;
  lastUpdated: number;
}

export enum Theme {
  LIGHT = 'light',
  DARK = 'dark',
  SYSTEM = 'system',
  FOCUS = 'focus',
  COMMUTE = 'commute',
  MEETING = 'meeting',
  RELAX = 'relax',
  SLEEP = 'sleep'
}

export interface ThemeMapping {
  contextState: string;
  theme: Theme;
  priority: number;
  conditions?: ThemeCondition[];
}

export interface ThemeCondition {
  type: ConditionType;
  operator: ConditionOperator;
  value: string | number | boolean;
}

export enum ConditionType {
  TIME_OF_DAY = 'time_of_day',
  BATTERY_LEVEL = 'battery_level',
  LOCATION_TYPE = 'location_type',
  AMBIENT_LIGHT = 'ambient_light'
}

export enum ConditionOperator {
  EQUALS = 'equals',
  NOT_EQUALS = 'not_equals',
  GREATER_THAN = 'greater_than',
  LESS_THAN = 'less_than',
  GREATER_THAN_OR_EQUAL = 'greater_than_or_equal',
  LESS_THAN_OR_EQUAL = 'less_than_or_equal',
  BETWEEN = 'between',
  CONTAINS = 'contains'
}

export enum FontSize {
  SMALL = 'small',
  NORMAL = 'normal',
  LARGE = 'large',
  EXTRA_LARGE = 'extra_large'
}

export interface ThemeColors {
  primary: string;
  primaryVariant: string;
  secondary: string;
  secondaryVariant: string;
  background: string;
  surface: string;
  error: string;
  onPrimary: string;
  onSecondary: string;
  onBackground: string;
  onSurface: string;
  onError: string;
}

export const themeColorPresets: Record<Theme, ThemeColors> = {
  [Theme.LIGHT]: {
    primary: '#6200EE',
    primaryVariant: '#3700B3',
    secondary: '#03DAC6',
    secondaryVariant: '#018786',
    background: '#FFFFFF',
    surface: '#FFFFFF',
    error: '#B00020',
    onPrimary: '#FFFFFF',
    onSecondary: '#000000',
    onBackground: '#000000',
    onSurface: '#000000',
    onError: '#FFFFFF'
  },
  [Theme.DARK]: {
    primary: '#BB86FC',
    primaryVariant: '#3700B3',
    secondary: '#03DAC6',
    secondaryVariant: '#03DAC6',
    background: '#121212',
    surface: '#121212',
    error: '#CF6679',
    onPrimary: '#000000',
    onSecondary: '#000000',
    onBackground: '#FFFFFF',
    onSurface: '#FFFFFF',
    onError: '#000000'
  },
  [Theme.FOCUS]: {
    primary: '#2196F3',
    primaryVariant: '#1565C0',
    secondary: '#4CAF50',
    secondaryVariant: '#2E7D32',
    background: '#F5F7FA',
    surface: '#FFFFFF',
    error: '#F44336',
    onPrimary: '#FFFFFF',
    onSecondary: '#FFFFFF',
    onBackground: '#1A1A2E',
    onSurface: '#1A1A2E',
    onError: '#FFFFFF'
  },
  [Theme.COMMUTE]: {
    primary: '#FF9800',
    primaryVariant: '#E65100',
    secondary: '#FFC107',
    secondaryVariant: '#FF8F00',
    background: '#FFF3E0',
    surface: '#FFFFFF',
    error: '#F44336',
    onPrimary: '#000000',
    onSecondary: '#000000',
    onBackground: '#3E2723',
    onSurface: '#3E2723',
    onError: '#FFFFFF'
  },
  [Theme.MEETING]: {
    primary: '#9C27B0',
    primaryVariant: '#6A1B9A',
    secondary: '#E91E63',
    secondaryVariant: '#C2185B',
    background: '#F3E5F5',
    surface: '#FFFFFF',
    error: '#F44336',
    onPrimary: '#FFFFFF',
    onSecondary: '#FFFFFF',
    onBackground: '#4A148C',
    onSurface: '#4A148C',
    onError: '#FFFFFF'
  },
  [Theme.RELAX]: {
    primary: '#009688',
    primaryVariant: '#00695C',
    secondary: '#8BC34A',
    secondaryVariant: '#558B2F',
    background: '#E8F5E9',
    surface: '#FFFFFF',
    error: '#F44336',
    onPrimary: '#FFFFFF',
    onSecondary: '#000000',
    onBackground: '#1B5E20',
    onSurface: '#1B5E20',
    onError: '#FFFFFF'
  },
  [Theme.SLEEP]: {
    primary: '#3F51B5',
    primaryVariant: '#1A237E',
    secondary: '#7986CB',
    secondaryVariant: '#303F9F',
    background: '#0A0A1A',
    surface: '#12122A',
    error: '#CF6679',
    onPrimary: '#FFFFFF',
    onSecondary: '#FFFFFF',
    onBackground: '#E8EAF6',
    onSurface: '#E8EAF6',
    onError: '#000000'
  },
  [Theme.SYSTEM]: {
    primary: '#6200EE',
    primaryVariant: '#3700B3',
    secondary: '#03DAC6',
    secondaryVariant: '#018786',
    background: '#FFFFFF',
    surface: '#FFFFFF',
    error: '#B00020',
    onPrimary: '#FFFFFF',
    onSecondary: '#000000',
    onBackground: '#000000',
    onSurface: '#000000',
    onError: '#FFFFFF'
  }
};
