export type ValueType = 'none' | 'units' | 'rating' | 'size' | 'traffic_lights';

export type UnitType = 'volume' | 'duration' | 'distance' | 'weight' | 'height';

// Specific units for each unit type
export type VolumeUnit = 'ml' | 'litres';
export type DurationUnit = 'seconds' | 'minutes' | 'hours';
export type DistanceUnit = 'cm' | 'metres' | 'km' | 'inches' | 'feet' | 'miles';
export type WeightUnit = 'kg' | 'pounds';
export type HeightUnit = 'metric' | 'imperial';

export type SpecificUnit = VolumeUnit | DurationUnit | DistanceUnit | WeightUnit | HeightUnit;

export type RatingSubType = 'stars' | 'numbers' | 'levels';

// Value configuration for multi-value event types
export interface ValueConfig {
  id: string;
  label: string; // User-defined label like "Distance", "Duration", "Heart Rate"
  valueType: ValueType;
  unitType?: UnitType;
  specificUnit?: SpecificUnit;
  ratingSubType?: RatingSubType; // For rating value types: 'stars' (1-5), 'numbers' (1-10), 'levels' (Very low - Very high)
}

export interface Event {
  id: string;
  typeId: string;
  timestamp: number;
  note?: string;
  // Legacy single value support (for backward compatibility)
  value?: string | number;
  unitType?: UnitType;
  specificUnit?: SpecificUnit;
  // New multi-value support
  values?: Record<string, string | number>; // key is ValueConfig.id
}

export interface EventType {
  id: string;
  name: string;
  color: string;
  icon?: string;
  // Legacy single value support (for backward compatibility)
  valueType?: ValueType;
  unitType?: UnitType;
  specificUnit?: SpecificUnit;
  // New multi-value support
  valueConfigs?: ValueConfig[];
  isPreset?: boolean; // True for built-in preset event types, false/undefined for user-created
}

export type TimeFrame = 'day' | 'week' | 'month' | 'custom';

export interface TimeRange {
  start: number;
  end: number;
}

export interface FrequencyData {
  date: string;
  count: number;
}

export interface CorrelationData {
  eventType1: string;
  eventType2: string;
  correlation: number;
}

export type DateRangePreset = '7days' | '30days' | '90days' | 'all' | 'custom';

export interface Graph {
  id: string;
  name: string;
  dateRangePreset: DateRangePreset;
  customStartDate?: number; // timestamp
  customEndDate?: number; // timestamp
  visibleEventTypeIds: string[]; // Array of event type IDs to show
  createdAt: number; // timestamp
  updatedAt: number; // timestamp
}

