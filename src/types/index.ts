export interface Event {
  id: string;
  typeId: string;
  timestamp: number;
  note?: string;
}

export interface EventType {
  id: string;
  name: string;
  color: string;
  icon?: string;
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

