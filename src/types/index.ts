export type ValueType = 'none' | 'units' | 'rating' | 'size' | 'rag';

export type UnitType = 'volume' | 'time' | 'distance' | 'weight' | 'height';

export interface Event {
  id: string;
  typeId: string;
  timestamp: number;
  note?: string;
  value?: string | number;
  unitType?: UnitType;
}

export interface EventType {
  id: string;
  name: string;
  color: string;
  icon?: string;
  valueType?: ValueType;
  unitType?: UnitType;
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

