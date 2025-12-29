export type ValueType = 'none' | 'units' | 'rating' | 'traffic_lights' | 'custom';

export type UnitType = 'volume' | 'duration' | 'distance' | 'weight' | 'height' | 'measurements' | 'speed';

// Custom value option
export interface CustomValueOption {
  id: string;
  label: string;
  emoji?: string; // Optional emoji for the option
}

// Custom value selection type
export type CustomValueSelectionType = 'single' | 'multi' | 'number' | 'text';

// Custom value configuration
export interface CustomValueConfig {
  selectionType: CustomValueSelectionType;
  options?: CustomValueOption[]; // Optional: only for single/multi select types
}

// Specific units for each unit type
export type VolumeUnit = 'ml' | 'litres' | 'cup' | 'unit';
export type DurationUnit = 'seconds' | 'minutes' | 'hours';
export type DistanceUnit = 'km' | 'miles';
export type WeightUnit = 'kg' | 'pounds';
export type HeightUnit = 'metric' | 'imperial';
export type MeasurementsUnit = 'cm' | 'metres' | 'inches' | 'feet';
export type SpeedUnit = 'min_per_km' | 'min_per_mile';

export type SpecificUnit = VolumeUnit | DurationUnit | DistanceUnit | WeightUnit | HeightUnit | MeasurementsUnit | SpeedUnit;

export type RatingSubType = 'stars' | 'numbers' | 'levels';

// Value configuration for multi-value event types
export interface ValueConfig {
  id: string;
  label: string; // User-defined label like "Distance", "Duration", "Heart Rate"
  valueType: ValueType;
  unitType?: UnitType;
  specificUnit?: SpecificUnit;
  ratingSubType?: RatingSubType; // For rating value types: 'stars' (1-5), 'numbers' (1-10), 'levels' (Very low - Very high)
  customValueConfig?: CustomValueConfig; // For custom value types
  showInList?: boolean; // Whether to show this value in the event list view (default: false, first 3 are true)
  required?: boolean; // Whether this value is required when recording an event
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
  values?: Record<string, string | number | string[]>; // key is ValueConfig.id, string[] for multi-select custom values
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

export type FilterOperator = 'equals' | 'not_equals' | 'greater_than' | 'less_than' | 'greater_than_or_equal' | 'less_than_or_equal' | 'in' | 'not_in';

export interface FilterCondition {
  valueConfigId: string; // The value config to filter on
  operator: FilterOperator;
  value: string | number | string[]; // The value(s) to compare against
}

export interface DataSelection {
  // Either eventTypeId (for parent selection) or both (for value config)
  eventTypeId?: string;
  valueConfigId?: string;
  // Metadata for display
  label: string; // e.g., "Run", "Sleep Rating", "Mood"
  dataType: 'numeric' | 'categorical';
  // Advanced filtering
  filters?: FilterCondition[]; // Conditions to filter events
}

export interface Graph {
  id: string;
  name: string;
  dateRangePreset: DateRangePreset;
  customStartDate?: number; // timestamp
  customEndDate?: number; // timestamp
  // New dual selection system
  dataSelection1?: DataSelection;
  dataSelection2?: DataSelection;
  // Legacy fields - keep for migration
  visibleEventTypeIds?: string[]; // Array of event type IDs to show
  selectedUnitValue?: {eventTypeId: string; valueConfigId: string}; // Selected unit value to display as line graph
  createdAt: number; // timestamp
  updatedAt: number; // timestamp
}

