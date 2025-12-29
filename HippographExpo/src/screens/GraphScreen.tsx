import React, {useState, useEffect, useRef} from 'react';
import {View, StyleSheet, Dimensions, ScrollView, TouchableOpacity, Modal, TextInput, FlatList, Alert} from 'react-native';
import * as Haptics from 'expo-haptics';
import {Ionicons} from '@expo/vector-icons';
import LottieView from 'lottie-react-native';
import {Card, Text, Button, Input, theme} from '../design-system';
import StorageService from '../services/StorageService';
import {Event, EventType, Graph, DateRangePreset, DataSelection, UnitType, SpecificUnit} from '../types';
import {EditIcon} from '../components/EditIcon';
import {PlusIcon} from '../components/PlusIcon';
import {DeleteIcon} from '../components/DeleteIcon';
import EventTypeFilterModal from '../components/EventTypeFilterModal';
import DataSelectionModal from '../components/DataSelectionModal';
import LineGraph from '../components/LineGraph';
import ScatterGraph from '../components/ScatterGraph';
import MatrixGraph from '../components/MatrixGraph';
import {getShortUnitLabel, SPECIFIC_UNITS} from '../constants/unitConstants';
import {
  DAY_OF_WEEK_CONFIG_ID,
  TIME_OF_DAY_CONFIG_ID,
  getDayOfWeek,
  getTimeOfDay,
  getAllDaysOfWeek,
} from '../constants/specialValueConfigs';

const screenWidth = Dimensions.get('window').width;

interface DataPoint {
  date: string;
  dayLabel: string;
  count: number;
  eventsByType: {[typeId: string]: number};
  events: Event[]; // Store actual events for 7-day view
  unitValue?: number; // Average unit value for this day (for line graph)
}

// New data structures for different chart types
interface ScatterDataPoint {
  x: number;
  y: number;
  event: Event;
  timestamp: number;
}

interface BarChartDataPoint {
  category: string;
  average: number;
  count: number;
  color?: string;
}

interface MatrixDataPoint {
  category1: string;
  category2: string;
  count: number;
}

interface SummaryDataPoint {
  category: string;
  count: number;
  percentage: number;
  color?: string;
}

// Helper function to convert values from base unit to display unit
const convertToDisplayUnit = (value: number, unitType: UnitType | undefined, specificUnit: SpecificUnit | undefined): number => {
  if (!unitType || !specificUnit) return value;
  
  if (unitType === 'distance') {
    // Distance is stored in cm, convert to display unit
    if (specificUnit === 'km') return value / 100000;
    else if (specificUnit === 'metres') return value / 100;
    else if (specificUnit === 'inches') return value / 2.54;
    else if (specificUnit === 'feet') return value / 30.48;
    else if (specificUnit === 'miles') return value / 160934.4;
    return value; // cm, return as-is
  } else if (unitType === 'weight') {
    // Weight is stored in kg, convert to display unit
    if (specificUnit === 'pounds') return value * 2.20462;
    return value; // kg, return as-is
  } else if (unitType === 'volume') {
    // Volume is stored in ml, convert to display unit
    if (specificUnit === 'litres') return value / 1000;
    if (specificUnit === 'cup') return value / 236.588;
    if (specificUnit === 'unit') return value; // unit, return as-is (stored as whole number)
    return value; // ml, return as-is
  }
  
  // For other unit types (duration, measurements, height, speed), values are already in the correct unit
  return value;
};

// Helper functions for data extraction
const extractNumericValue = (event: Event, selection: DataSelection, eventTypes: EventType[]): number | null => {
  if (!selection.valueConfigId) {
    // Parent event type - no numeric value
    return null;
  }
  
  // Handle special time of day config
  if (selection.valueConfigId === TIME_OF_DAY_CONFIG_ID) {
    return getTimeOfDay(event.timestamp);
  }
  
  const eventType = eventTypes.find(t => t.id === event.typeId);
  if (!eventType) return null;
  
  const valueConfig = eventType.valueConfigs?.find(c => c.id === selection.valueConfigId);
  if (!valueConfig) return null;
  
  // Get value from event.values
  if (event.values && event.values[selection.valueConfigId] !== undefined) {
    const value = event.values[selection.valueConfigId];
    if (typeof value === 'number') {
      // Convert from base unit to display unit
      return convertToDisplayUnit(value, valueConfig.unitType, valueConfig.specificUnit);
    }
  }
  
  return null;
};

const extractCategoricalValue = (event: Event, selection: DataSelection, eventTypes: EventType[]): string[] => {
  if (!selection.valueConfigId) {
    // Parent event type - return event type name
    const eventType = eventTypes.find(t => t.id === event.typeId);
    return eventType ? [eventType.name] : [];
  }
  
  // Handle special day of week config
  if (selection.valueConfigId === DAY_OF_WEEK_CONFIG_ID) {
    return [getDayOfWeek(event.timestamp)];
  }
  
  const eventType = eventTypes.find(t => t.id === event.typeId);
  if (!eventType) return [];
  
  const valueConfig = eventType.valueConfigs?.find(c => c.id === selection.valueConfigId);
  if (!valueConfig) return [];
  
  // Get value from event.values
  if (event.values && event.values[selection.valueConfigId] !== undefined) {
    const value = event.values[selection.valueConfigId];
    
    // Handle multi-select (array of strings)
    if (Array.isArray(value)) {
      return value;
    }
    
    // Handle rating, traffic lights, single select
    if (typeof value === 'string') {
      return [value];
    }
    
    if (typeof value === 'number') {
      // For ratings, convert number to string
      return [value.toString()];
    }
  }
  
  return [];
};

// Helper function to evaluate a filter condition against an event
const evaluateFilterCondition = (
  event: Event,
  filter: {valueConfigId: string; operator: string; value: string | number | string[]},
  eventTypes: EventType[]
): boolean => {
  const eventType = eventTypes.find(t => t.id === event.typeId);
  if (!eventType) return false;
  
  // Handle special configs
  let eventValue: string | number | string[] | null = null;
  
  if (filter.valueConfigId === DAY_OF_WEEK_CONFIG_ID) {
    eventValue = getDayOfWeek(event.timestamp);
  } else if (filter.valueConfigId === TIME_OF_DAY_CONFIG_ID) {
    eventValue = getTimeOfDay(event.timestamp);
  } else {
    // Get value from event.values
    if (event.values && event.values[filter.valueConfigId] !== undefined) {
      const rawValue = event.values[filter.valueConfigId];
      
      // Convert to appropriate type
      if (Array.isArray(rawValue)) {
        eventValue = rawValue;
      } else if (typeof rawValue === 'number') {
        // For numeric comparisons, keep as number
        const valueConfig = eventType.valueConfigs?.find(c => c.id === filter.valueConfigId);
        if (valueConfig && valueConfig.unitType) {
          // Convert to display unit for comparison
          eventValue = convertToDisplayUnit(rawValue, valueConfig.unitType, valueConfig.specificUnit);
        } else {
          // For ratings stored as numbers, convert to string for categorical comparison
          eventValue = rawValue.toString();
        }
      } else {
        eventValue = rawValue;
      }
    }
  }
  
  if (eventValue === null || eventValue === undefined) return false;
  
  // Evaluate operator
  switch (filter.operator) {
    case 'equals':
      if (Array.isArray(eventValue)) {
        return eventValue.includes(filter.value as string);
      }
      return String(eventValue) === String(filter.value);
    
    case 'not_equals':
      if (Array.isArray(eventValue)) {
        return !eventValue.includes(filter.value as string);
      }
      return String(eventValue) !== String(filter.value);
    
    case 'greater_than':
      const numVal = typeof eventValue === 'number' ? eventValue : parseFloat(String(eventValue));
      const filterNum = typeof filter.value === 'number' ? filter.value : parseFloat(String(filter.value));
      return !isNaN(numVal) && !isNaN(filterNum) && numVal > filterNum;
    
    case 'less_than':
      const numVal2 = typeof eventValue === 'number' ? eventValue : parseFloat(String(eventValue));
      const filterNum2 = typeof filter.value === 'number' ? filter.value : parseFloat(String(filter.value));
      return !isNaN(numVal2) && !isNaN(filterNum2) && numVal2 < filterNum2;
    
    case 'greater_than_or_equal':
      const numVal3 = typeof eventValue === 'number' ? eventValue : parseFloat(String(eventValue));
      const filterNum3 = typeof filter.value === 'number' ? filter.value : parseFloat(String(filter.value));
      return !isNaN(numVal3) && !isNaN(filterNum3) && numVal3 >= filterNum3;
    
    case 'less_than_or_equal':
      const numVal4 = typeof eventValue === 'number' ? eventValue : parseFloat(String(eventValue));
      const filterNum4 = typeof filter.value === 'number' ? filter.value : parseFloat(String(filter.value));
      return !isNaN(numVal4) && !isNaN(filterNum4) && numVal4 <= filterNum4;
    
    case 'in':
      if (!Array.isArray(filter.value)) return false;
      const filterValueArray = filter.value as string[];
      if (Array.isArray(eventValue)) {
        return eventValue.some(v => filterValueArray.includes(v));
      }
      return filterValueArray.includes(String(eventValue));
    
    case 'not_in':
      if (!Array.isArray(filter.value)) return false;
      const filterValueArray2 = filter.value as string[];
      if (Array.isArray(eventValue)) {
        return !eventValue.some(v => filterValueArray2.includes(v));
      }
      return !filterValueArray2.includes(String(eventValue));
    
    default:
      return true;
  }
};

const getEventsForSelection = (events: Event[], selection: DataSelection, eventTypes: EventType[] = []): Event[] => {
  let filtered = events;
  
  // First filter by event type
  if (selection.eventTypeId) {
    filtered = filtered.filter(e => e.typeId === selection.eventTypeId);
  }
  
  // Then filter by value config existence
  if (selection.valueConfigId) {
    // Special configs are always available (derived from timestamp)
    if (selection.valueConfigId !== DAY_OF_WEEK_CONFIG_ID && selection.valueConfigId !== TIME_OF_DAY_CONFIG_ID) {
      filtered = filtered.filter(e => {
        if (!e.values) return false;
        return e.values[selection.valueConfigId!] !== undefined;
      });
    }
  }
  
  // Apply filter conditions if any
  if (selection.filters && selection.filters.length > 0 && eventTypes.length > 0) {
    filtered = filtered.filter(event => {
      // All filter conditions must pass (AND logic)
      return selection.filters!.every(filter => 
        evaluateFilterCondition(event, filter, eventTypes)
      );
    });
  }
  
  return filtered;
};

// Data processing functions for different chart types
const processScatterData = (
  events: Event[],
  selection1: DataSelection,
  selection2: DataSelection,
  eventTypes: EventType[]
): ScatterDataPoint[] => {
  const scatterPoints: ScatterDataPoint[] = [];
  
  // Filter events for each selection (applies filters)
  const filteredEvents1 = getEventsForSelection(events, selection1, eventTypes);
  const filteredEvents2 = getEventsForSelection(events, selection2, eventTypes);
  
  // Find events that appear in both filtered sets and have both values
  const eventsWithBothValues = filteredEvents1.filter(e1 => 
    filteredEvents2.some(e2 => e1.id === e2.id)
  );
  
  eventsWithBothValues.forEach(event => {
    const xValue = extractNumericValue(event, selection1, eventTypes);
    const yValue = extractNumericValue(event, selection2, eventTypes);
    
    if (xValue !== null && yValue !== null) {
      scatterPoints.push({
        x: xValue,
        y: yValue,
        event,
        timestamp: event.timestamp,
      });
    }
  });
  
  return scatterPoints;
};

const getAllPossibleCategories = (categoricalSelection: DataSelection, eventTypes: EventType[]): string[] => {
  if (!categoricalSelection.valueConfigId) {
    // Parent event type - return empty array (can't determine all possible categories)
    return [];
  }
  
  // Handle special day of week config
  if (categoricalSelection.valueConfigId === DAY_OF_WEEK_CONFIG_ID) {
    return getAllDaysOfWeek();
  }
  
  const eventType = eventTypes.find(t => t.id === categoricalSelection.eventTypeId);
  if (!eventType) return [];
  
  const valueConfig = eventType.valueConfigs?.find(c => c.id === categoricalSelection.valueConfigId);
  if (!valueConfig) return [];
  
  // Get all possible categories based on value config type
  if (valueConfig.valueType === 'rating') {
    if (valueConfig.ratingSubType === 'stars') {
      return ['1', '2', '3', '4', '5'];
    } else if (valueConfig.ratingSubType === 'numbers') {
      return ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'];
    } else if (valueConfig.ratingSubType === 'levels') {
      return ['very_low', 'low', 'medium', 'high', 'very_high'];
    }
  } else if (valueConfig.valueType === 'traffic_lights') {
    return ['red', 'amber', 'green'];
  } else if (valueConfig.valueType === 'custom' && valueConfig.customValueConfig?.options) {
    return valueConfig.customValueConfig.options.map(opt => opt.label);
  }
  
  return [];
};

const processBarChartData = (
  events: Event[],
  numericSelection: DataSelection,
  categoricalSelection: DataSelection,
  eventTypes: EventType[]
): BarChartDataPoint[] => {
  // Get all possible categories
  const allPossibleCategories = getAllPossibleCategories(categoricalSelection, eventTypes);
  
  // Filter events for each selection (applies filters)
  const filteredNumericEvents = getEventsForSelection(events, numericSelection, eventTypes);
  const filteredCategoricalEvents = getEventsForSelection(events, categoricalSelection, eventTypes);
  
  // Combine events from both selections (union) - getEventsForSelection already filtered them
  const relevantEvents = [...filteredNumericEvents, ...filteredCategoricalEvents].filter((event, index, self) =>
    index === self.findIndex(e => e.id === event.id)
  );
  
  // Group events by day (timestamp normalized to start of day)
  const eventsByDay: {[dayKey: string]: Event[]} = {};
  
  relevantEvents.forEach(event => {
    const dayStart = new Date(event.timestamp);
    dayStart.setHours(0, 0, 0, 0);
    const dayKey = dayStart.getTime().toString();
    
    if (!eventsByDay[dayKey]) {
      eventsByDay[dayKey] = [];
    }
    eventsByDay[dayKey].push(event);
  });
  
  // For each category, store daily averages
  const categoryDailyAverages: {[category: string]: number[]} = {};
  const categoryColors: {[category: string]: string} = {};
  
  // Initialize all possible categories with empty arrays
  allPossibleCategories.forEach(category => {
    categoryDailyAverages[category] = [];
  });
  
  // Get color from categorical event type
  const categoricalEventType = eventTypes.find(t => t.id === categoricalSelection.eventTypeId);
  const defaultColor = categoricalEventType?.color;
  
  // Process each day
  Object.values(eventsByDay).forEach(dayEvents => {
    // Get all numeric values from events matching numeric selection (can be from different event types)
    const numericValues: number[] = [];
    dayEvents.forEach(event => {
      const numericValue = extractNumericValue(event, numericSelection, eventTypes);
      if (numericValue !== null) {
        numericValues.push(numericValue);
      }
    });
    
    // Get all categorical values from events matching categorical selection (can be from different event types)
    const categoricalValues = new Set<string>();
    dayEvents.forEach(event => {
      const categories = extractCategoricalValue(event, categoricalSelection, eventTypes);
      categories.forEach(cat => categoricalValues.add(cat));
    });
    
    // Only process days where BOTH numeric and categorical values exist
    if (numericValues.length > 0 && categoricalValues.size > 0) {
      // Calculate daily average of numeric values for this day
      const dailyAverage = numericValues.reduce((sum, val) => sum + val, 0) / numericValues.length;
      
      // Add this daily average to each category found on this day
      categoricalValues.forEach(category => {
        if (!categoryDailyAverages[category]) {
          categoryDailyAverages[category] = [];
        }
        categoryDailyAverages[category].push(dailyAverage);
        
        // Set color if not already set
        if (!categoryColors[category] && defaultColor) {
          categoryColors[category] = defaultColor;
        }
      });
    }
  });
  
  // Helper function to sort categories
  const sortCategories = (a: string, b: string): number => {
    // Try to parse as numbers first
    const aNum = parseFloat(a);
    const bNum = parseFloat(b);
    
    if (!isNaN(aNum) && !isNaN(bNum)) {
      return aNum - bNum; // Numeric sort
    }
    
    // For days of week, use Monday-Sunday order
    const dayOrder: {[key: string]: number} = {
      'Monday': 1,
      'Tuesday': 2,
      'Wednesday': 3,
      'Thursday': 4,
      'Friday': 5,
      'Saturday': 6,
      'Sunday': 7,
    };
    
    if (dayOrder[a] !== undefined && dayOrder[b] !== undefined) {
      return dayOrder[a] - dayOrder[b];
    }
    
    // For levels, use predefined order
    const levelOrder: {[key: string]: number} = {
      'very_low': 1,
      'low': 2,
      'medium': 3,
      'high': 4,
      'very_high': 5,
    };
    
    if (levelOrder[a] !== undefined && levelOrder[b] !== undefined) {
      return levelOrder[a] - levelOrder[b];
    }
    
    // For traffic lights, use predefined order
    const trafficLightOrder: {[key: string]: number} = {
      'red': 1,
      'amber': 2,
      'green': 3,
    };
    
    if (trafficLightOrder[a] !== undefined && trafficLightOrder[b] !== undefined) {
      return trafficLightOrder[a] - trafficLightOrder[b];
    }
    
    // Default to alphabetical
    return a.localeCompare(b);
  };
  
  // Use all possible categories, sorted in order
  const sortedCategories = allPossibleCategories.length > 0 
    ? [...allPossibleCategories].sort(sortCategories)
    : Object.keys(categoryDailyAverages).sort(sortCategories);
  
  // Calculate average of daily averages for each category (including empty ones)
  return sortedCategories.map(category => {
    const dailyAverages = categoryDailyAverages[category] || [];
    return {
      category,
      average: dailyAverages.length > 0 
        ? dailyAverages.reduce((sum, val) => sum + val, 0) / dailyAverages.length 
        : 0,
      count: dailyAverages.length, // Number of days with this category
      color: categoryColors[category] || defaultColor,
    };
  });
};

const processMatrixData = (
  events: Event[],
  selection1: DataSelection,
  selection2: DataSelection,
  eventTypes: EventType[]
): MatrixDataPoint[] => {
  const matrixMap: {[key: string]: number} = {};
  
  // Get all possible categories for both selections
  const allCategories1 = getAllPossibleCategories(selection1, eventTypes);
  const allCategories2 = getAllPossibleCategories(selection2, eventTypes);
  
  // Filter events for each selection
  const events1 = getEventsForSelection(events, selection1, eventTypes);
  const events2 = getEventsForSelection(events, selection2, eventTypes);
  
  // Group events by day (timestamp normalized to start of day)
  const events1ByDay: {[dayKey: string]: Event[]} = {};
  const events2ByDay: {[dayKey: string]: Event[]} = {};
  
  events1.forEach(event => {
    const dayStart = new Date(event.timestamp);
    dayStart.setHours(0, 0, 0, 0);
    const dayKey = dayStart.getTime().toString();
    if (!events1ByDay[dayKey]) {
      events1ByDay[dayKey] = [];
    }
    events1ByDay[dayKey].push(event);
  });
  
  events2.forEach(event => {
    const dayStart = new Date(event.timestamp);
    dayStart.setHours(0, 0, 0, 0);
    const dayKey = dayStart.getTime().toString();
    if (!events2ByDay[dayKey]) {
      events2ByDay[dayKey] = [];
    }
    events2ByDay[dayKey].push(event);
  });
  
  // Find days where both event types have data
  const commonDays = Object.keys(events1ByDay).filter(dayKey => events2ByDay[dayKey]);
  
  // For each common day, create matrix entries for all combinations
  commonDays.forEach(dayKey => {
    const dayEvents1 = events1ByDay[dayKey];
    const dayEvents2 = events2ByDay[dayKey];
    
    // Get all categories from selection1 events on this day
    const categories1Set = new Set<string>();
    dayEvents1.forEach(event => {
      const categories = extractCategoricalValue(event, selection1, eventTypes);
      categories.forEach(cat => categories1Set.add(cat));
    });
    
    // Get all categories from selection2 events on this day
    const categories2Set = new Set<string>();
    dayEvents2.forEach(event => {
      const categories = extractCategoricalValue(event, selection2, eventTypes);
      categories.forEach(cat => categories2Set.add(cat));
    });
    
    // Create matrix entries for all combinations on this day
    categories1Set.forEach(cat1 => {
      categories2Set.forEach(cat2 => {
        const key = `${cat1}|||${cat2}`;
        matrixMap[key] = (matrixMap[key] || 0) + 1;
      });
    });
  });
  
  // Initialize all possible combinations with 0 if they don't exist
  if (allCategories1.length > 0 && allCategories2.length > 0) {
    allCategories1.forEach(cat1 => {
      allCategories2.forEach(cat2 => {
        const key = `${cat1}|||${cat2}`;
        if (!(key in matrixMap)) {
          matrixMap[key] = 0;
        }
      });
    });
  }
  
  // Convert to array
  return Object.entries(matrixMap).map(([key, count]) => {
    const [category1, category2] = key.split('|||');
    return {category1, category2, count};
  });
};

const processEventSummaryBarChartData = (
  events: Event[],
  selection: DataSelection,
  eventTypes: EventType[]
): BarChartDataPoint[] => {
  // Filter events to only include those matching the selection
  const filteredEvents = getEventsForSelection(events, selection, eventTypes);
  
  // Get all possible categories
  const allPossibleCategories = getAllPossibleCategories(selection, eventTypes);
  
  const categoryMap: {[category: string]: {count: number; color?: string}} = {};
  
  filteredEvents.forEach(event => {
    const categories = extractCategoricalValue(event, selection, eventTypes);
    
    categories.forEach(category => {
      if (!categoryMap[category]) {
        categoryMap[category] = {count: 0};
        
        // Try to get color from event type
        const eventType = eventTypes.find(t => t.id === selection.eventTypeId);
        if (eventType) {
          categoryMap[category].color = eventType.color;
        }
      }
      categoryMap[category].count += 1;
    });
  });
  
  // Helper function to sort categories
  const sortCategories = (a: string, b: string): number => {
    // Try to parse as numbers first
    const aNum = parseFloat(a);
    const bNum = parseFloat(b);
    
    if (!isNaN(aNum) && !isNaN(bNum)) {
      return aNum - bNum; // Numeric sort
    }
    
    // For days of week, use Monday-Sunday order
    const dayOrder: {[key: string]: number} = {
      'Monday': 1,
      'Tuesday': 2,
      'Wednesday': 3,
      'Thursday': 4,
      'Friday': 5,
      'Saturday': 6,
      'Sunday': 7,
    };
    
    if (dayOrder[a] !== undefined && dayOrder[b] !== undefined) {
      return dayOrder[a] - dayOrder[b];
    }
    
    // For levels, use predefined order
    const levelOrder: {[key: string]: number} = {
      'very_low': 1,
      'low': 2,
      'medium': 3,
      'high': 4,
      'very_high': 5,
    };
    
    if (levelOrder[a] !== undefined && levelOrder[b] !== undefined) {
      return levelOrder[a] - levelOrder[b];
    }
    
    // For traffic lights, use predefined order
    const trafficLightOrder: {[key: string]: number} = {
      'red': 1,
      'amber': 2,
      'green': 3,
    };
    
    if (trafficLightOrder[a] !== undefined && trafficLightOrder[b] !== undefined) {
      return trafficLightOrder[a] - trafficLightOrder[b];
    }
    
    // Default to alphabetical
    return a.localeCompare(b);
  };
  
  // Use all possible categories, sorted in order
  const sortedCategories = allPossibleCategories.length > 0 
    ? [...allPossibleCategories].sort(sortCategories)
    : Object.keys(categoryMap).sort(sortCategories);
  
  // Get color from event type
  const eventType = eventTypes.find(t => t.id === selection.eventTypeId);
  const defaultColor = eventType?.color;
  
  // Convert to bar chart format with counts
  return sortedCategories.map(category => {
    const data = categoryMap[category] || {count: 0};
    return {
      category,
      average: data.count, // Use count as the "average" value for bar chart
      count: data.count,
      color: data.color || defaultColor,
    };
  });
};

const processSummaryData = (
  events: Event[],
  selection: DataSelection,
  eventTypes: EventType[]
): SummaryDataPoint[] => {
  // Filter events to only include those matching the selection
  const filteredEvents = getEventsForSelection(events, selection, eventTypes);
  
  const categoryMap: {[category: string]: {count: number; color?: string}} = {};
  
  filteredEvents.forEach(event => {
    const categories = extractCategoricalValue(event, selection, eventTypes);
    
    categories.forEach(category => {
      if (!categoryMap[category]) {
        categoryMap[category] = {count: 0};
        
        // Try to get color from event type
        if (!selection.valueConfigId) {
          const eventType = eventTypes.find(t => t.id === event.typeId);
          if (eventType) {
            categoryMap[category].color = eventType.color;
          }
        }
      }
      categoryMap[category].count += 1;
    });
  });
  
  const totalCount = Object.values(categoryMap).reduce((sum, data) => sum + data.count, 0);
  
  // Convert to array and calculate percentages
  return Object.entries(categoryMap).map(([category, data]) => ({
    category,
    count: data.count,
    percentage: totalCount > 0 ? (data.count / totalCount) * 100 : 0,
    color: data.color,
  })).sort((a, b) => b.count - a.count); // Sort by count descending
};

// Generate graph name from data selections
const generateGraphName = (
  dataSelection1?: DataSelection,
  dataSelection2?: DataSelection,
  eventTypes?: EventType[],
  fallbackIndex?: number
): string => {
  const parts: string[] = [];
  
  if (dataSelection1) {
    // Format: "EventType: ValueConfig" or just "EventType" if no value config
    if (dataSelection1.valueConfigId && eventTypes) {
      const eventType = eventTypes.find(t => t.id === dataSelection1.eventTypeId);
      const valueConfig = eventType?.valueConfigs?.find(c => c.id === dataSelection1.valueConfigId);
      if (eventType && valueConfig) {
        parts.push(`${eventType.name}: ${valueConfig.label}`);
      } else {
        // Fallback to label if event type not found
        parts.push(dataSelection1.label);
      }
    } else {
      // No value config, just event type name
      parts.push(dataSelection1.label);
    }
  }
  
  if (dataSelection2) {
    // Format: "EventType: ValueConfig" or just "EventType" if no value config
    if (dataSelection2.valueConfigId && eventTypes) {
      const eventType = eventTypes.find(t => t.id === dataSelection2.eventTypeId);
      const valueConfig = eventType?.valueConfigs?.find(c => c.id === dataSelection2.valueConfigId);
      if (eventType && valueConfig) {
        parts.push(`${eventType.name}: ${valueConfig.label}`);
      } else {
        // Fallback to label if event type not found
        parts.push(dataSelection2.label);
      }
    } else {
      // No value config, just event type name
      parts.push(dataSelection2.label);
    }
  }
  
  if (parts.length > 0) {
    return parts.join(' vs. ');
  }
  
  // Fallback to default name
  return fallbackIndex !== undefined ? `Hippograph ${fallbackIndex}` : 'Hippograph';
};

const GraphScreen = () => {
  const [graphs, setGraphs] = useState<Graph[]>([]);
  const [selectedGraphId, setSelectedGraphId] = useState<string | null>(null);
  const [data, setData] = useState<DataPoint[]>([]); // Legacy data for bar charts
  const [scatterData, setScatterData] = useState<ScatterDataPoint[]>([]);
  const [barChartData, setBarChartData] = useState<BarChartDataPoint[]>([]);
  const [matrixData, setMatrixData] = useState<MatrixDataPoint[]>([]);
  const [summaryData, setSummaryData] = useState<SummaryDataPoint[]>([]);
  const [chartType, setChartType] = useState<'scatter' | 'bar' | 'matrix' | 'summary' | 'line' | 'legacy' | null>(null);
  const [eventTypes, setEventTypes] = useState<EventType[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [totalEvents, setTotalEvents] = useState(0);
  const [showPresetMenu, setShowPresetMenu] = useState(false);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [showDataSelectionModal, setShowDataSelectionModal] = useState(false);
  const [showGraphSelector, setShowGraphSelector] = useState(false);
  const [expandedEventTypeId, setExpandedEventTypeId] = useState<string | null>(null);
  const [isEditingName, setIsEditingName] = useState(false);
  const [dateOffsets, setDateOffsets] = useState<{[graphId: string]: number}>({}); // Track date offset per graph
  const nameInputRef = useRef<TextInput>(null);
  const flatListRef = useRef<FlatList>(null);
  const dataCacheRef = useRef<{[graphId: string]: DataPoint[]}>({}); // Cache data per graph
  const cogAnimationRefs = useRef<Map<string, LottieView | null>>(new Map());

  const selectedGraph = graphs.find(g => g.id === selectedGraphId);
  const selectedGraphIndex = graphs.findIndex(g => g.id === selectedGraphId);

  useEffect(() => {
    loadGraphs();
    loadEventTypes();
  }, []);

  // Track previous filter values to detect changes
  const prevFiltersRef = useRef<{selection1?: string; selection2?: string}>({});
  
  useEffect(() => {
    if (selectedGraph) {
      // Check if filters have changed by comparing stringified versions
      const currentFilters1 = selectedGraph?.dataSelection1?.filters ? JSON.stringify(selectedGraph.dataSelection1.filters) : '';
      const currentFilters2 = selectedGraph?.dataSelection2?.filters ? JSON.stringify(selectedGraph.dataSelection2.filters) : '';
      const prevFilters1 = prevFiltersRef.current.selection1 || '';
      const prevFilters2 = prevFiltersRef.current.selection2 || '';
      
      // Update ref
      prevFiltersRef.current = {
        selection1: currentFilters1,
        selection2: currentFilters2,
      };
      
      // Reload data if filters changed or graph changed
      loadData();
    } else {
      // Don't clear data when no graph is selected - keep it for when user returns
      // This prevents the line graph from disappearing when switching views
    }
  }, [
    selectedGraph, 
    selectedGraph?.dateRangePreset, 
    selectedGraph?.visibleEventTypeIds, 
    selectedGraph?.selectedUnitValue, 
    selectedGraph?.dataSelection1,
    selectedGraph?.dataSelection2,
    dateOffsets
  ]);

  useEffect(() => {
    // Auto-expand event type when filter modal opens if one is selected
    if (showFilterModal && selectedGraph?.selectedUnitValue) {
      setExpandedEventTypeId(selectedGraph.selectedUnitValue.eventTypeId);
    } else if (!showFilterModal) {
      setExpandedEventTypeId(null);
    }
  }, [showFilterModal, selectedGraph?.selectedUnitValue]);

  useEffect(() => {
    // Scroll to selected graph when graphs change
    if (selectedGraphIndex >= 0 && flatListRef.current) {
      flatListRef.current.scrollToIndex({
        index: selectedGraphIndex,
        animated: false,
      });
    }
  }, [graphs.length, selectedGraphId]);

  const loadEventTypes = async () => {
    const types = await StorageService.getEventTypes();
    setEventTypes(types);
  };

  const loadGraphs = async () => {
    try {
      const savedGraphs = await StorageService.getGraphs();
      if (savedGraphs.length === 0) {
        // Get enabled event types (currently toggled on)
        const enabledTypeIds = await StorageService.getEnabledEventTypes();
        
        // Use enabled types if available, otherwise use empty array (user can add filters later)
        const defaultVisibleIds = enabledTypeIds && enabledTypeIds.length > 0 
          ? enabledTypeIds 
          : [];
        
        // Create default graph
        const defaultGraph: Graph = {
          id: Date.now().toString(),
          name: 'My first Hippograph',
          dateRangePreset: 'all',
          visibleEventTypeIds: defaultVisibleIds,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
        await StorageService.addGraph(defaultGraph);
        setGraphs([defaultGraph]);
        setSelectedGraphId(defaultGraph.id);
      } else {
        // Migrate old graphs to new structure if needed
        const migratedGraphs = savedGraphs.map(graph => {
          // If graph doesn't have dataSelection1 but has visibleEventTypeIds, it's a legacy graph
          // No automatic migration - keep them as-is so they continue to work in legacy mode
          // User can manually convert by using the data selection modal
          return graph;
        });
        setGraphs(migratedGraphs);
        setSelectedGraphId(migratedGraphs[0].id);
      }
    } catch (error) {
      console.error('Error loading graphs:', error);
    }
  };

  const saveGraph = async (graph: Graph) => {
    try {
      await StorageService.updateGraph(graph);
      setGraphs(prev => prev.map(g => g.id === graph.id ? graph : g));
    } catch (error) {
      console.error('Error saving graph:', error);
    }
  };

  const createNewGraph = async () => {
    try {
      // Create new graph with new data selection system
      const newGraph: Graph = {
        id: Date.now().toString(),
        name: generateGraphName(undefined, undefined, eventTypes, graphs.length + 1),
        dateRangePreset: 'all',
        dataSelection1: undefined,
        dataSelection2: undefined,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      await StorageService.addGraph(newGraph);
      setGraphs(prev => [...prev, newGraph]);
      setSelectedGraphId(newGraph.id);
      setShowGraphSelector(false);
      // Open data selection modal for the new graph
      setTimeout(() => setShowDataSelectionModal(true), 300);
    } catch (error) {
      console.error('Error creating graph:', error);
    }
  };

  const confirmDeleteGraph = (id: string, name: string) => {
    Alert.alert(
      'Delete HippoGraph',
      `Are you sure you want to delete "${name}"?`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteGraph(id),
        },
      ],
      { cancelable: true }
    );
  };

  const deleteGraph = async (id: string) => {
    try {
      await StorageService.deleteGraph(id);
      const remainingGraphs = graphs.filter(g => g.id !== id);
      setGraphs(remainingGraphs);
      if (remainingGraphs.length > 0) {
        setSelectedGraphId(remainingGraphs[0].id);
      } else {
        // Create default graph if none remain
        await createNewGraph();
      }
      setShowGraphSelector(false);
    } catch (error) {
      console.error('Error deleting graph:', error);
    }
  };

  const updateGraph = (updates: Partial<Graph>) => {
    if (!selectedGraph) return;
    const updated = {...selectedGraph, ...updates, updatedAt: Date.now()};
    saveGraph(updated);
  };

  const loadData = async (graphOverride?: Graph) => {
    const graphToUse = graphOverride || selectedGraph;
    if (!graphToUse) return;
    
    try {
      const allEvents = await StorageService.getEvents();
      const types = await StorageService.getEventTypes();
      setEventTypes(types);
      setEvents(allEvents);
      setTotalEvents(allEvents.length);

      // Get date range based on selection
      const days = graphOverride ? getDaysForDateRangeForGraph(graphOverride) : getDaysForDateRange();
      
      // Filter events by date range
      const startDate = days.length > 0 ? days[0].getTime() : 0;
      const endDate = days.length > 0 ? days[days.length - 1].getTime() + 24 * 60 * 60 * 1000 : Date.now();
      const events = allEvents.filter(e => e.timestamp >= startDate && e.timestamp < endDate);

      const {dataSelection1, dataSelection2} = graphToUse;

      // Determine chart type and process data
      if (dataSelection1 && dataSelection2) {
        // Two selections
        if (dataSelection1.dataType === 'numeric' && dataSelection2.dataType === 'numeric') {
          // Scatter plot
          const scatter = processScatterData(events, dataSelection1, dataSelection2, types);
          setScatterData(scatter);
          setChartType('scatter');
          dataCacheRef.current[graphToUse.id] = []; // Clear legacy cache
        } else if (
          (dataSelection1.dataType === 'numeric' && dataSelection2.dataType === 'categorical') ||
          (dataSelection1.dataType === 'categorical' && dataSelection2.dataType === 'numeric')
        ) {
          // Bar chart (numeric + categorical)
          const numericSel = dataSelection1.dataType === 'numeric' ? dataSelection1 : dataSelection2;
          const categoricalSel = dataSelection1.dataType === 'categorical' ? dataSelection1 : dataSelection2;
          const bars = processBarChartData(events, numericSel, categoricalSel, types);
          setBarChartData(bars);
          setChartType('bar');
          dataCacheRef.current[graphToUse.id] = []; // Clear legacy cache
        } else {
          // Matrix chart (2 categorical)
          const matrix = processMatrixData(events, dataSelection1, dataSelection2, types);
          setMatrixData(matrix);
          setChartType('matrix');
          dataCacheRef.current[graphToUse.id] = []; // Clear legacy cache
        }
      } else if (dataSelection1) {
        // Single selection
        if (dataSelection1.dataType === 'numeric') {
          // Line graph
          const processedData = processEventsData(events, days, dataSelection1, types);
          setData(processedData);
          setChartType('line');
          dataCacheRef.current[graphToUse.id] = processedData;
        } else {
          // Event summary - show as bar chart with counts
          const barData = processEventSummaryBarChartData(events, dataSelection1, types);
          setBarChartData(barData);
          setChartType('bar');
          dataCacheRef.current[graphToUse.id] = []; // Clear legacy cache
        }
      } else {
        // No data selections - show empty state instead of falling back to legacy mode
        setChartType(null);
        setData([]);
        dataCacheRef.current[graphToUse.id] = [];
      }
    } catch (error) {
      console.error('Error loading graph data:', error);
    }
  };

  const getDaysForDateRange = (): Date[] => {
    if (!selectedGraph) return [];
    
    const days: Date[] = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let numDays: number;
    switch (selectedGraph.dateRangePreset) {
      case '7days':
        numDays = 7;
        break;
      case '30days':
        numDays = 30;
        break;
      case '90days':
        numDays = 90;
        break;
      case 'all':
        numDays = 365; // Max 1 year
        break;
      default:
        numDays = 90;
    }
    
    // Get the offset for this graph (default to 0 if not set)
    // Negative offset means future dates, positive means past dates
    const offset = dateOffsets[selectedGraph.id] || 0;
    
    // Calculate the end date based on offset
    // Negative offset goes into the future
    const endDate = new Date(today);
    endDate.setDate(today.getDate() - (offset * numDays));
    
    const startDate = new Date(endDate);
    startDate.setDate(endDate.getDate() - (numDays - 1));

    const currentDate = new Date(startDate);
    while (currentDate <= endDate) {
      days.push(new Date(currentDate));
      currentDate.setDate(currentDate.getDate() + 1);
    }
    return days;
  };

  const getDayLabel = (day: Date, index: number, totalDays: number): string => {
    // For 7 days: show every other day (3-4 labels)
    if (totalDays <= 7) {
      if (index % 2 === 0) {
        return day.toLocaleDateString('en-US', {month: 'short', day: 'numeric'});
      }
      return '';
    }
    
    // For 8-14 days: show every 3rd day
    if (totalDays <= 14) {
      if (index % 3 === 0) {
        return day.toLocaleDateString('en-US', {month: 'short', day: 'numeric'});
      }
      return '';
    }
    
    // For 15-30 days: show every 7th day (weekly)
    if (totalDays <= 30) {
      if (index % 7 === 0) {
        return day.toLocaleDateString('en-US', {month: 'short', day: 'numeric'});
      }
      return '';
    }
    
    // For 31-60 days: show every 10th day
    if (totalDays <= 60) {
      if (index % 10 === 0) {
        return day.toLocaleDateString('en-US', {month: 'short', day: 'numeric'});
      }
      return '';
    }
    
    // For 61-90 days: show month label on 1st of month or start
    if (totalDays <= 90) {
      if (day.getDate() === 1 || index === 0) {
        return day.toLocaleDateString('en-US', {month: 'short'});
      }
      return '';
    }
    
    // For 90+ days: show monthly (every ~30 days)
    if (index % 30 === 0) {
      return day.toLocaleDateString('en-US', {month: 'short'});
    }
    return '';
  };

  const processEventsData = (events: Event[], days: Date[], dataSelection?: DataSelection, types?: EventType[]): DataPoint[] => {
    if (!selectedGraph) return [];
    
    const eventTypesArray = types || eventTypes;
    
    // Filter events by selection (new mode) or visible event types (legacy mode)
    let filteredEvents = events;
    if (dataSelection) {
      // New mode - filter events matching the data selection
      filteredEvents = getEventsForSelection(events, dataSelection, eventTypesArray);
    } else if (selectedGraph.visibleEventTypeIds && selectedGraph.visibleEventTypeIds.length > 0) {
      // Legacy mode - filter by visible event types
      filteredEvents = events.filter(e => selectedGraph.visibleEventTypeIds!.includes(e.typeId));
    }
    
    // Get unit value info from either dataSelection (new) or selectedUnitValue (legacy)
    let unitValueEventTypeId: string | undefined;
    let unitValueConfigId: string | undefined;
    
    if (dataSelection && dataSelection.valueConfigId) {
      // New mode - single numeric selection
      unitValueEventTypeId = dataSelection.eventTypeId;
      unitValueConfigId = dataSelection.valueConfigId;
    } else if (selectedGraph.selectedUnitValue) {
      // Legacy mode
      unitValueEventTypeId = selectedGraph.selectedUnitValue.eventTypeId;
      unitValueConfigId = selectedGraph.selectedUnitValue.valueConfigId;
    }
    
    return days.map((day, index) => {
      const dayStart = day.getTime();
      const dayEnd = dayStart + 24 * 60 * 60 * 1000;

      // Filter events for this day
      const dayEvents = filteredEvents.filter(
        e => e.timestamp >= dayStart && e.timestamp < dayEnd,
      );

      // Count events by type
      const eventsByType: {[typeId: string]: number} = {};
      dayEvents.forEach(event => {
        eventsByType[event.typeId] = (eventsByType[event.typeId] || 0) + 1;
      });

      // Calculate unit value for this day if selected
      // Use filteredEvents to ensure advanced filters are applied
      let unitValue: number | undefined;
      if (unitValueEventTypeId && unitValueConfigId) {
        // Filter events for this day from the already-filtered events (which includes advanced filters)
        const allDayEvents = filteredEvents.filter(
          e => e.timestamp >= dayStart && e.timestamp < dayEnd,
        );
        
        // Filter events matching the selected event type
        const matchingEvents = allDayEvents.filter(e => e.typeId === unitValueEventTypeId);
        
        if (matchingEvents.length > 0) {
          // Extract unit values from matching events and convert to display units
          const values: number[] = [];
          matchingEvents.forEach(event => {
            if (dataSelection && dataSelection.valueConfigId) {
              // New mode - use extractNumericValue which handles unit conversion
              const convertedValue = extractNumericValue(event, dataSelection, eventTypesArray);
              if (convertedValue !== null) {
                values.push(convertedValue);
              }
            } else if (event.values && event.values[unitValueConfigId!] !== undefined) {
              // Legacy mode - extract and convert manually
              const val = event.values[unitValueConfigId!];
              // Skip array values (multi-select), only handle single values
              if (Array.isArray(val)) return;
              const numVal = typeof val === 'string' ? parseFloat(val) : val;
              if (typeof numVal === 'number' && !isNaN(numVal) && numVal !== null && numVal !== undefined) {
                // Convert to display unit
                const eventType = eventTypesArray.find(t => t.id === event.typeId);
                const valueConfig = eventType?.valueConfigs?.find(c => c.id === unitValueConfigId);
                if (valueConfig?.valueType === 'units' && valueConfig.unitType && valueConfig.specificUnit) {
                  const convertedVal = convertToDisplayUnit(numVal, valueConfig.unitType, valueConfig.specificUnit);
                  values.push(convertedVal);
                } else {
                  values.push(numVal);
                }
              }
            } else if (event.typeId === unitValueEventTypeId && event.value !== undefined) {
              // Legacy single value support
              const numVal = typeof event.value === 'string' ? parseFloat(event.value) : event.value;
              if (!isNaN(numVal) && numVal !== null && numVal !== undefined) {
                values.push(numVal);
              }
            }
          });
          
          // Calculate average if multiple values, or use single value
          if (values.length > 0) {
            unitValue = values.reduce((sum, val) => sum + val, 0) / values.length;
          }
        }
      }

      return {
        date: day.toISOString().split('T')[0],
        dayLabel: getDayLabel(day, index, days.length),
        count: dayEvents.length,
        eventsByType,
        events: dayEvents, // Store actual events for rendering
        unitValue,
      };
    });
  };

  const maxCount = Math.max(...data.map(d => d.count), 1);

  const getEventTypeColor = (typeId: string): string => {
    const type = eventTypes.find(t => t.id === typeId);
    return type?.color || theme.colors.primary;
  };

  const isToday = (dateString: string): boolean => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const date = new Date(dateString);
    date.setHours(0, 0, 0, 0);
    return date.getTime() === today.getTime();
  };

  const toggleEventTypeVisibility = (typeId: string) => {
    if (!selectedGraph || !selectedGraph.visibleEventTypeIds) return;
    
    // Toggle visibility independently of unit value selection
    const newVisible = selectedGraph.visibleEventTypeIds.includes(typeId)
      ? selectedGraph.visibleEventTypeIds.filter(id => id !== typeId)
      : [...selectedGraph.visibleEventTypeIds, typeId];
    
    // Only update visibility, don't touch selectedUnitValue
    updateGraph({visibleEventTypeIds: newVisible});
  };

  const selectAllEventTypes = () => {
    if (!selectedGraph) return;
    const allTypeIds = eventTypes.map(t => t.id);
    updateGraph({visibleEventTypeIds: allTypeIds});
  };

  const deselectAllEventTypes = () => {
    if (!selectedGraph) return;
    updateGraph({visibleEventTypeIds: []});
  };

  const handlePresetChange = (preset: DateRangePreset) => {
    if (!selectedGraph) return;
    
    updateGraph({dateRangePreset: preset});
    // Reset offset when changing preset
    setDateOffsets(prev => ({...prev, [selectedGraph.id]: 0}));
    setShowPresetMenu(false);
  };

  const handleSwipeLeft = (graphId: string) => {
    // Swipe left - go to previous period
    setDateOffsets(prev => ({
      ...prev,
      [graphId]: (prev[graphId] || 0) + 1,
    }));
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleSwipeRight = (graphId: string) => {
    // Swipe right - go to next period (can go into future)
    setDateOffsets(prev => {
      const currentOffset = prev[graphId] || 0;
      return {
        ...prev,
        [graphId]: currentOffset - 1,
      };
    });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const getPresetLabel = (): string => {
    if (!selectedGraph) return '';
    
    switch (selectedGraph.dateRangePreset) {
      case '7days':
        return '7 days';
      case '30days':
        return '30 days';
      case '90days':
        return '90 days';
      case 'all':
        return 'All time';
      default:
        return '7 days';
    }
  };

  const handleNameChange = (name: string) => {
    if (!selectedGraph) return;
    updateGraph({name});
  };

  const handleNameBlur = () => {
    setIsEditingName(false);
  };

  const handleDataSelectionsChange = (selection1?: DataSelection, selection2?: DataSelection) => {
    if (!selectedGraph) return;
    // Generate new name based on selections
    const newName = generateGraphName(selection1, selection2, eventTypes);
    const updatedGraph = {
      ...selectedGraph,
      dataSelection1: selection1,
      dataSelection2: selection2,
      name: newName,
      updatedAt: Date.now(),
    };
    updateGraph({
      dataSelection1: selection1,
      dataSelection2: selection2,
      name: newName,
    });
    // Explicitly reload data with updated graph to ensure filters are applied immediately
    // Don't wait for state update - use the updated graph directly
    setTimeout(() => {
      // Reload with the updated graph data
      loadData(updatedGraph);
    }, 50);
  };
  
  const getDaysForDateRangeForGraph = (graph: Graph): Date[] => {
    if (!graph) return [];
    
    const days: Date[] = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let numDays: number;
    switch (graph.dateRangePreset) {
      case '7days':
        numDays = 7;
        break;
      case '30days':
        numDays = 30;
        break;
      case '90days':
        numDays = 90;
        break;
      case 'all':
        // For "all time", get all events and find the earliest date
        return []; // Will be handled by filtering all events
      default:
        numDays = 30;
    }

    for (let i = 0; i < numDays; i++) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      days.unshift(date);
    }

    return days;
  };

  const getPresetLabelForGraph = (g: Graph): string => {
    switch (g.dateRangePreset) {
      case '7days':
        return '7 days';
      case '30days':
        return '30 days';
      case '90days':
        return '90 days';
      case 'all':
        return 'All time';
      default:
        return '7 days';
    }
  };

  const renderBarChart = (data: BarChartDataPoint[], graph: Graph) => {
    if (data.length === 0) {
      return (
        <View style={styles.emptyChart}>
          <Text variant="body" color="textSecondary">No data for selected combination</Text>
        </View>
      );
    }

    // Check if this is an event summary (single categorical selection with no numeric)
    const isEventSummary = !graph.dataSelection2 && graph.dataSelection1?.dataType === 'categorical';
    
    // Get unit label for y-axis title
    let unitLabelForTitle = '';
    const numericSelection = (graph.dataSelection1?.dataType === 'numeric' ? graph.dataSelection1 : graph.dataSelection2) || 
                            (graph.dataSelection2?.dataType === 'numeric' ? graph.dataSelection2 : graph.dataSelection1);
    const categoricalSelection = (graph.dataSelection1?.dataType === 'categorical' ? graph.dataSelection1 : graph.dataSelection2) ||
                                 (graph.dataSelection2?.dataType === 'categorical' ? graph.dataSelection2 : graph.dataSelection1);
    
    // Check if numeric selection is time of day
    const isTimeOfDay = numericSelection?.valueConfigId === TIME_OF_DAY_CONFIG_ID;
    
    if (numericSelection?.valueConfigId) {
      if (isTimeOfDay) {
        // Special handling for time of day - show "hours"
        unitLabelForTitle = 'hours';
      } else {
        const eventType = eventTypes.find(t => t.id === numericSelection.eventTypeId);
        const valueConfig = eventType?.valueConfigs?.find(c => c.id === numericSelection.valueConfigId);
        if (valueConfig?.valueType === 'units' && valueConfig.unitType && valueConfig.specificUnit) {
          // Get the short unit label (e.g., "km" instead of "Kilometres (km)")
          unitLabelForTitle = getShortUnitLabel(valueConfig.unitType, valueConfig.specificUnit);
        }
      }
    }
    
    const yAxisTitle = isEventSummary 
      ? 'Total counts'
      : (numericSelection?.label 
        ? (unitLabelForTitle ? `${numericSelection.label} (${unitLabelForTitle})` : numericSelection.label)
        : 'Value');
    const xAxisTitle = categoricalSelection?.label || 'Category';

    // For time of day, always use 0-24 hour range
    const maxAverage = isTimeOfDay ? 24 : Math.max(...data.map(d => d.average), 1);
    const xAxisHeight = 30; // Space for category labels (reduced since we only show 2 letters)
    const chartHeight = 280; // Reduced to fit without scrolling
    // Calculate available width: screen width - wrapper padding - card margins - card padding - y-axis width
    const wrapperPadding = theme.spacing.xs; // graphCardWrapper paddingHorizontal
    const cardMargin = theme.spacing.md; // chartCard margin
    const cardPadding = theme.spacing.md; // Card padding="md"
    const yAxisWidth = 40;
    const yAxisTitleWidth = 30; // Width for y-axis title
    const chartWidth = screenWidth - (wrapperPadding * 2) - (cardMargin * 2) - (cardPadding * 2) - yAxisTitleWidth - yAxisWidth;
    const availableHeight = chartHeight - xAxisHeight; // Height available for bars (220px)
    const barWidth = Math.max(20, (chartWidth / data.length) - 20); // Bar width with spacing
    
    // Generate y-axis tick values (from max to min, top to bottom)
    // For event summaries, ensure we show all whole numbers from 0 to maxAverage
    let yTicks: number[] = [];
    if (isEventSummary) {
      // For counts, show all whole numbers from 0 to maxAverage (rounded up)
      const maxCount = Math.ceil(maxAverage);
      for (let i = maxCount; i >= 0; i--) {
        yTicks.push(i);
      }
    } else if (isTimeOfDay) {
      // For time of day, show evenly spaced ticks from 0 to 24
      const numTicks = 12; // Show every 2 hours (0, 2, 4, ..., 24)
      for (let i = numTicks; i >= 0; i--) {
        const tickValue = (24 / numTicks) * i;
        yTicks.push(tickValue);
      }
    } else {
      // For numeric values, use evenly spaced ticks
      const numTicks = 5;
      for (let i = numTicks; i >= 0; i--) {
        const tickValue = (maxAverage / numTicks) * i;
        yTicks.push(tickValue);
      }
    }

    return (
      <View style={styles.chartContainer}>
        <View style={styles.barChartWithAxes}>
          {/* Y-axis title */}
          <View style={styles.yAxisTitleContainer}>
            <Text style={styles.yAxisTitle} numberOfLines={2}>
              {yAxisTitle}
            </Text>
          </View>
          <View style={styles.barChartContent}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.verticalBarChartContainer}>
            {/* Y-axis labels */}
            <View style={[styles.yAxisContainer, {height: chartHeight}]}>
              {yTicks.map((tick, index) => {
                const positionFromBottom = (tick / maxAverage) * availableHeight;
                let labelText: string;
                if (isEventSummary) {
                  labelText = tick.toString();
                } else if (isTimeOfDay) {
                  // Format as 24-hour time (HH:00)
                  const hours = Math.floor(tick);
                  labelText = `${hours.toString().padStart(2, '0')}:00`;
                } else {
                  labelText = tick.toFixed(1);
                }
                return (
                  <Text 
                    key={index} 
                    style={[
                      styles.yAxisLabel,
                      {
                        position: 'absolute',
                        bottom: xAxisHeight + positionFromBottom,
                        transform: [{translateY: 5}], // Center the label on the grid line
                      }
                    ]}
                  >
                    {labelText}
                  </Text>
                );
              })}
            </View>
            
            {/* Chart area */}
            <View style={[styles.verticalBarChartArea, {height: chartHeight}]}>
              {/* Y-axis grid lines */}
              <View style={[styles.yAxisGrid, {bottom: xAxisHeight, height: availableHeight}]}>
                {yTicks.map((tick, index) => {
                  const positionFromBottom = (tick / maxAverage) * availableHeight;
                  return (
                    <View 
                      key={index} 
                      style={[
                        styles.gridLine,
                        {bottom: positionFromBottom}
                      ]} 
                    />
                  );
                })}
              </View>
              
              {/* Bars */}
              <View style={[styles.verticalBarsContainer, {height: availableHeight, bottom: xAxisHeight}]}>
                {data.map((item, index) => {
                  const barHeight = (item.average / maxAverage) * availableHeight;
                  const color = item.color || theme.colors.primary;
                  
                  return (
                    <View key={index} style={[styles.verticalBarWrapper, {height: availableHeight}]}>
                      <View style={styles.verticalBarContainer}>
                        <View 
                          style={[
                            styles.verticalBar, 
                            {
                              height: barHeight,
                              width: barWidth,
                              backgroundColor: color,
                              position: 'absolute',
                              bottom: 0,
                            }
                          ]} 
                        />
                      </View>
                      <Text style={styles.verticalBarLabel} numberOfLines={1}>
                        {item.category.substring(0, 2)}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </View>
          </View>
        </ScrollView>
        {/* X-axis title */}
        <View style={styles.xAxisTitleContainer}>
          <Text style={styles.xAxisTitle} numberOfLines={2}>
            {xAxisTitle}
          </Text>
        </View>
      </View>
      </View>
      </View>
    );
  };

  const renderSummaryChart = (data: SummaryDataPoint[]) => {
    if (data.length === 0) {
      return (
        <View style={styles.emptyChart}>
          <Text variant="body" color="textSecondary">No data</Text>
        </View>
      );
    }

    const maxCount = Math.max(...data.map(d => d.count), 1);
    const chartWidth = screenWidth - theme.spacing.md * 4 - theme.spacing.lg * 2;
    const barHeight = 40;
    const maxBarWidth = chartWidth - 150; // Space for labels and percentages

    return (
      <ScrollView style={styles.chartContainer}>
        <View style={styles.barChartContainer}>
          {data.map((item, index) => {
            const barWidth = (item.count / maxCount) * maxBarWidth;
            const color = item.color || theme.colors.primary;
            
            return (
              <View key={index} style={styles.barChartRow}>
                <Text style={styles.barChartLabel} numberOfLines={1}>
                  {item.category}
                </Text>
                <View style={styles.barChartBarContainer}>
                  <View 
                    style={[
                      styles.barChartBar, 
                      {width: barWidth, backgroundColor: color}
                    ]} 
                  />
                  <Text style={styles.barChartValue}>
                    {item.count} ({item.percentage.toFixed(0)}%)
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>
    );
  };

  const renderGraphCard = (graph: Graph) => {
    const isSelected = graph.id === selectedGraphId;
    // Use cached data if available, otherwise use current data if selected, or empty array
    const cachedData = dataCacheRef.current[graph.id];
    const graphData = isSelected ? data : (cachedData || []);
    const graphMaxCount = graphData.length > 0 ? Math.max(...graphData.map(d => d.count), 1) : 1;
    // Calculate maxUnitValue per graph using graphData (not global data)
    const maxUnitValue = graph.selectedUnitValue && graphData.length > 0
      ? Math.max(...graphData.map(d => d.unitValue || 0).filter(v => v > 0), 1)
      : 0;
    const visibleEventTypesArray = graph.visibleEventTypeIds 
      ? eventTypes.filter(t => graph.visibleEventTypeIds!.includes(t.id))
      : [];
    const canNavigate = graph.dateRangePreset !== 'all';
    const currentOffset = dateOffsets[graph.id] || 0;

    return (
      <View style={styles.graphCardWrapper}>
        <Card padding="md" style={styles.chartCard}>
          {/* Graph Name */}
          <View style={styles.graphNameContainer}>
            {isSelected && isEditingName ? (
              <Input
                ref={nameInputRef}
                style={styles.graphNameInput}
                containerStyle={styles.graphNameInputContainer}
                value={graph.name}
                onChangeText={(name) => {
                  const updated = {...graph, name, updatedAt: Date.now()};
                  saveGraph(updated);
                }}
                onBlur={() => setIsEditingName(false)}
                autoFocus
                placeholder="Graph name"
                returnKeyType="done"
              />
            ) : (
              <View style={styles.graphNameButton}>
                <Text variant="subheading" style={styles.graphNameText} numberOfLines={1}>
                  {graph.name}
                </Text>
                <View style={styles.graphNameActions}>
                  {isSelected && (
                    <TouchableOpacity
                      onPress={() => {
                        setIsEditingName(true);
                        setTimeout(() => nameInputRef.current?.focus(), 100);
                      }}
                      hitSlop={{top: 10, bottom: 10, left: 10, right: 10}}>
                      <EditIcon size={18} color={theme.colors.textSecondary} />
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      confirmDeleteGraph(graph.id, graph.name);
                    }}
                    hitSlop={{top: 10, bottom: 10, left: 10, right: 10}}>
                    <DeleteIcon size={22} color={theme.colors.textSecondary} />
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>

          {/* Date Range Selector and Filter - Inside Card */}
          <View style={styles.filterContainer}>
            <View style={styles.dateRangeContainer}>
              {canNavigate && isSelected && (
                <TouchableOpacity
                  style={styles.dateNavButton}
                  onPress={() => handleSwipeLeft(graph.id)}
                  disabled={false}>
                  <Ionicons 
                    name="chevron-back" 
                    size={20} 
                    color={theme.colors.text} 
                  />
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={styles.filterButton}
                onPress={() => {
                  if (isSelected) {
                    setShowPresetMenu(!showPresetMenu);
                  }
                }}>
                <Text variant="body" style={styles.filterButtonText}>
                  {getPresetLabelForGraph(graph)}
                </Text>
                {isSelected && <Text style={styles.filterButtonIcon}>▼</Text>}
              </TouchableOpacity>
              {canNavigate && isSelected && (
                <TouchableOpacity
                  style={styles.dateNavButton}
                  onPress={() => handleSwipeRight(graph.id)}>
                  <Ionicons 
                    name="chevron-forward" 
                    size={20} 
                    color={theme.colors.text} 
                  />
                </TouchableOpacity>
              )}
            </View>

            <TouchableOpacity
              style={styles.typeFilterButton}
              onPress={() => {
                if (isSelected) {
                  // Play cog animation
                  const animationRef = cogAnimationRefs.current.get(graph.id);
                  if (animationRef) {
                    animationRef.play();
                  }
                  // Use new data selection modal for new graphs (with or without dataSelection1)
                  // Only use legacy filter modal if graph has visibleEventTypeIds (legacy graph)
                  if (graph.visibleEventTypeIds) {
                    setShowFilterModal(true);
                  } else {
                    setShowDataSelectionModal(true);
                  }
                }
              }}>
              <LottieView
                ref={(ref) => {
                  if (ref) {
                    cogAnimationRefs.current.set(graph.id, ref);
                  } else {
                    cogAnimationRefs.current.delete(graph.id);
                  }
                }}
                source={require('../../assets/animations/gear-spin.json')}
                loop={false}
                autoPlay={false}
                style={styles.cogAnimation}
              />
              {graph.visibleEventTypeIds && graph.visibleEventTypeIds.length < eventTypes.length && (
                <View style={styles.filterBadge}>
                  <Text style={styles.filterBadgeText}>{graph.visibleEventTypeIds.length}</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>

          {/* Chart */}
          {isSelected && graph.dataSelection1 === undefined ? (
            // Empty state for new graphs with no data selections
            <View style={styles.emptyChart}>
              <Text variant="body" color="textSecondary" style={styles.emptyText}>
                Select data to display
              </Text>
              <Button
                title="Select data"
                onPress={() => setShowDataSelectionModal(true)}
                variant="primary"
                size="medium"
                style={{marginTop: theme.spacing.md}}
              />
            </View>
          ) : isSelected && graph.dataSelection1 ? (
            // New chart rendering based on data selections
            <View>
                  {chartType === 'scatter' && (
                    <ScatterGraph
                      scatterData={scatterData}
                      graph={graph}
                      eventTypes={eventTypes}
                      styles={styles}
                    />
                  )}
                  {chartType === 'bar' && renderBarChart(barChartData, graph)}
                  {chartType === 'matrix' && (
                    <MatrixGraph
                      matrixData={matrixData}
                      graph={graph}
                      eventTypes={eventTypes}
                      styles={styles}
                    />
                  )}
                  {chartType === 'summary' && renderSummaryChart(summaryData)}
                  {chartType === 'line' && graphData.length > 0 && (
                <LineGraph
                  graphData={graphData}
                  dataSelection1={graph.dataSelection1!}
                  eventTypes={eventTypes}
                  dateRangePreset={graph.dateRangePreset}
                  styles={styles}
                />
              )}
            </View>
          ) : isSelected && graphData.length > 0 && graph.dataSelection1 === undefined ? (() => {
            // Legacy chart rendering - only show if no dataSelection1 (legacy graph)
            // Calculate available width once for the entire chart
            const cardMargin = theme.spacing.md * 2; // Left and right margins
            const cardPadding = theme.spacing.lg * 2; // Left and right padding
            const chartPadding = theme.spacing.xs * 2; // Left and right padding
            const availableWidth = screenWidth - cardMargin - cardPadding - chartPadding;
            const itemWidth = Math.max(1, availableWidth / graphData.length);
            
            return (
            <View style={styles.chartContainer}>
              {/* Line Graph Overlay for Unit Values */}
              {graph.selectedUnitValue && graphData && graphData.length > 0 && (() => {
                // Recalculate maxUnitValue here to ensure it's always fresh
                const unitValues = graphData
                  .map(d => d.unitValue)
                  .filter((v): v is number => v !== undefined && v !== null && v > 0);
                
                // Early return if no unit values found
                if (unitValues.length === 0) return null;
                
                const currentMaxUnitValue = Math.max(...unitValues, 1);
                
                if (currentMaxUnitValue <= 0) return null;
                
                const chartWidth = availableWidth;
                const chartHeight = 250;
                const barWidth = itemWidth;
                const selectedEventType = eventTypes.find(t => t.id === graph.selectedUnitValue!.eventTypeId);
                const lineColor = selectedEventType?.color || theme.colors.primary;
                const is90DayView = graph.dateRangePreset === '90days';
                
                // Calculate points
                const points = graphData
                  .map((point, index) => {
                    if (point.unitValue === undefined || point.unitValue === null) return null;
                    const x = (index + 0.5) * barWidth;
                    const y = chartHeight - ((point.unitValue / currentMaxUnitValue) * chartHeight);
                    return {x, y, value: point.unitValue};
                  })
                  .filter((p): p is {x: number; y: number; value: number} => p !== null);
                
                if (points.length === 0) return null;
                
                return (
                  <View style={styles.lineGraphOverlay} pointerEvents="none">
                    {/* Draw lines between points */}
                    {points.map((point, index) => {
                      if (index === 0) return null;
                      const prevPoint = points[index - 1];
                      const dx = point.x - prevPoint.x;
                      const dy = point.y - prevPoint.y;
                      const length = Math.sqrt(dx * dx + dy * dy);
                      const angle = Math.atan2(dy, dx) * (180 / Math.PI);
                      
                      return (
                        <View
                          key={`line-${index}`}
                          style={[
                            styles.lineGraphLine,
                            {
                              left: prevPoint.x,
                              top: prevPoint.y,
                              width: length,
                              transform: [{rotate: `${angle}deg`}],
                              backgroundColor: lineColor,
                            },
                          ]}
                        />
                      );
                    })}
                    {/* Draw points - only for 7-day and 30-day views, not 90-day */}
                    {!is90DayView && points.map((point, index) => {
                      const pointSize = 8;
                      const pointRadius = pointSize / 2;
                      
                      return (
                        <View
                          key={`point-${index}`}
                          style={[
                            styles.lineGraphPoint,
                            {
                              left: point.x - pointRadius,
                              top: point.y - pointRadius,
                              width: pointSize,
                              height: pointSize,
                              borderRadius: pointRadius,
                              backgroundColor: lineColor,
                              borderWidth: 0, // Remove borders
                            },
                          ]}
                        />
                      );
                    })}
                  </View>
                );
              })()}
              <View style={styles.chart}>
                {graphData.map((point, index) => {
                  const height = (point.count / graphMaxCount) * 200;
                  const eventTypeIds = Object.keys(point.eventsByType);
                  const is7DayView = graph.dateRangePreset === '7days';
                  const is30DayView = graph.dateRangePreset === '30days';
                  const is90DayView = graph.dateRangePreset === '90days';
                  const useSimpleLabels = graphData.length <= 14;

                  return (
                    <View key={index} style={[styles.barContainer, {width: itemWidth}]}>
                      {point.count > 0 ? (
                        is7DayView ? (
                          // Colored circles with emojis for 7-day view
                          // Only show events from visible event types
                          <View style={styles.eventCirclesContainer}>
                            {point.events
                              .filter(event => graph.visibleEventTypeIds?.includes(event.typeId) ?? true)
                              .map((event, eventIndex) => {
                                const eventType = eventTypes.find(t => t.id === event.typeId);
                                const circleColor = eventType?.color || theme.colors.primary;
                                // Get emoji from event's selected custom value option, or fall back to event type emoji
                                let emoji = eventType?.icon || '●';
                                if (eventType && event.values) {
                                  // Check if event has any custom value configs with selected options that have emojis
                                  if (eventType.valueConfigs) {
                                    for (const config of eventType.valueConfigs) {
                                      if (config.valueType === 'custom' && config.customValueConfig) {
                                        const value = event.values[config.id];
                                        if (value) {
                                          if (config.customValueConfig.selectionType === 'single') {
                                            // Single select: value is option ID
                                            const option = config.customValueConfig.options?.find(
                                              opt => opt.id === value.toString()
                                            );
                                            if (option?.emoji) {
                                              emoji = option.emoji;
                                              break;
                                            }
                                          } else if (config.customValueConfig.selectionType === 'multi') {
                                            // Multi select: value is comma-separated option IDs
                                            const selectedIds = value.toString().split(',').filter(v => v.trim());
                                            const firstOption = selectedIds
                                              .map(id => config.customValueConfig?.options?.find(opt => opt.id === id))
                                              .find(opt => opt?.emoji);
                                            if (firstOption?.emoji) {
                                              emoji = firstOption.emoji;
                                              break;
                                            }
                                          }
                                        }
                                      }
                                    }
                                  }
                                }
                                const isFuture = event.timestamp > Date.now();
                                return (
                                  <View
                                    key={event.id}
                                    style={[
                                      styles.eventCircle,
                                      {
                                        backgroundColor: isFuture ? 'transparent' : circleColor,
                                        borderWidth: isFuture ? 2 : 0,
                                        borderColor: isFuture ? circleColor : 'transparent',
                                        marginTop: eventIndex > 0 ? 4 : 0,
                                      },
                                    ]}>
                                    <Text style={styles.eventCircleEmoji}>{emoji}</Text>
                                  </View>
                                );
                              })}
                          </View>
                        ) : is30DayView || is90DayView ? (
                          // Small colored circle dots (no emojis) for 30-day and 90-day views
                          // Only show events from visible event types
                          <View style={styles.eventDotsContainer}>
                            {point.events
                              .filter(event => graph.visibleEventTypeIds?.includes(event.typeId) ?? true)
                              .map((event, eventIndex) => {
                                const eventType = eventTypes.find(t => t.id === event.typeId);
                                const circleColor = eventType?.color || theme.colors.primary;
                                const dotSize = is90DayView ? 8 : 10; // Smaller for 90 days
                                const spacing = is90DayView ? 2 : 3;
                                const filteredEvents = point.events.filter(e => graph.visibleEventTypeIds?.includes(e.typeId) ?? true);
                                return (
                                  <View
                                    key={event.id}
                                    style={[
                                      styles.eventDot,
                                      {
                                        width: dotSize,
                                        height: dotSize,
                                        borderRadius: dotSize / 2,
                                        backgroundColor: circleColor,
                                        marginBottom: eventIndex < filteredEvents.length - 1 ? spacing : 0,
                                      },
                                    ]}
                                  />
                                );
                              })}
                          </View>
                        ) : (
                          // Bar chart for other ranges (all time)
                          <View style={styles.barStack}>
                            {eventTypeIds.map((typeId, typeIndex) => {
                              const typeCount = point.eventsByType[typeId];
                              const typeHeight = (typeCount / graphMaxCount) * 200;
                              return (
                                <View
                                  key={typeId}
                                  style={[
                                    styles.barSegment,
                                    {
                                      height: Math.max(typeHeight, 4),
                                      backgroundColor: getEventTypeColor(typeId),
                                      borderRadius: theme.borderRadius.sm,
                                    },
                                  ]}
                                />
                              );
                            })}
                          </View>
                        )
                      ) : (
                        is7DayView || is30DayView || is90DayView ? null : <View style={[styles.emptyBar]} />
                      )}
                      {useSimpleLabels && (
                        <Text 
                          variant="caption" 
                          style={[
                            styles.barLabel,
                            isToday(point.date) && styles.todayLabel
                          ]} 
                          numberOfLines={1}>
                          {point.dayLabel}
                        </Text>
                      )}
                    </View>
                  );
                })}
              </View>

              {/* X-axis labels border for 7-day and 30-day views */}
              {(graph.dateRangePreset === '7days' || graph.dateRangePreset === '30days') && (
                <View style={styles.xAxisLabelsBorder} />
              )}

              {/* X-axis labels for 30+ day ranges */}
              {graphData.length > 14 && (
                <View style={[
                  styles.xAxisLabels,
                  graphData.length > 60 && styles.xAxisLabelsBorder
                ]}>
                  {graphData.map((point, index) => {
                    if (point.dayLabel !== '') {
                      const position = (index / (graphData.length - 1)) * 100;
                      return (
                        <Text 
                          key={index} 
                          variant="caption" 
                          style={[
                            styles.xAxisLabel,
                            { left: `${position}%` },
                            isToday(point.date) && styles.todayLabel
                          ]}>
                          {point.dayLabel}
                        </Text>
                      );
                    }
                    return null;
                  })}
                </View>
              )}

              {/* Legend - Only show visible event types */}
              <View style={styles.legend}>
                {visibleEventTypesArray.map(type => (
                  <View key={type.id} style={styles.legendItem}>
                    <View
                      style={[
                        styles.legendColor,
                        {backgroundColor: type.color},
                      ]}
                    />
                    <Text variant="caption" style={styles.legendText}>
                      {type.name}
                    </Text>
                  </View>
                ))}
                {/* Unit value line legend */}
                {graph.selectedUnitValue && (() => {
                  const selectedEventType = eventTypes.find(t => t.id === graph.selectedUnitValue!.eventTypeId);
                  const selectedValueConfig = selectedEventType?.valueConfigs?.find(c => c.id === graph.selectedUnitValue!.valueConfigId);
                  if (!selectedEventType || !selectedValueConfig) return null;
                  return (
                    <View style={styles.legendItem}>
                      <View
                        style={[
                          styles.legendLine,
                          {backgroundColor: selectedEventType.color},
                        ]}
                      />
                      <Text variant="caption" style={styles.legendText}>
                        {selectedValueConfig.label}
                      </Text>
                    </View>
                  );
                })()}
              </View>
            </View>
            );
          })() : isSelected ? (
            <View style={styles.emptyState}>
              <Text variant="body" color="textSecondary" style={styles.emptyText}>
                No data to display yet.{'\n'}Record some events to see them here!
              </Text>
            </View>
          ) : (
            <View style={styles.emptyState}>
              <Text variant="body" color="textSecondary" style={styles.emptyText}>
                Swipe to view this graph
              </Text>
            </View>
          )}
        </Card>
      </View>
    );
  };

  const handleViewableItemsChanged = useRef(({viewableItems}: any) => {
    if (viewableItems.length > 0 && viewableItems[0].isViewable) {
      const newSelectedId = viewableItems[0].item.id;
      if (newSelectedId !== selectedGraphId) {
        setSelectedGraphId(newSelectedId);
      }
    }
  }).current;

  const viewabilityConfig = useRef({
    itemVisiblePercentThreshold: 50,
  }).current;

  if (!selectedGraph || graphs.length === 0) {
    return (
      <View style={styles.container}>
        <Text variant="body" color="textSecondary">Loading...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Text variant="heading">HippoGraphs</Text>
          <TouchableOpacity
            onPress={() => {
              createNewGraph();
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            }}
            style={styles.addGraphButton}
            activeOpacity={0.7}>
            <PlusIcon size={16} color={theme.colors.text} />
          </TouchableOpacity>
        </View>
        <TouchableOpacity
          style={styles.graphSelectorButton}
          onPress={() => setShowGraphSelector(true)}>
          <Ionicons name="list-outline" size={22} color={theme.colors.text} />
        </TouchableOpacity>
      </View>

      <FlatList
        ref={flatListRef}
        data={graphs}
        renderItem={({item}) => renderGraphCard(item)}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onViewableItemsChanged={handleViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        getItemLayout={(data, index) => ({
          length: screenWidth,
          offset: screenWidth * index,
          index,
        })}
        contentContainerStyle={styles.flatListContent}
        onScrollToIndexFailed={(info) => {
          // Handle scroll to index failure
          setTimeout(() => {
            if (flatListRef.current && info.index < graphs.length) {
              flatListRef.current.scrollToIndex({index: info.index, animated: false});
            }
          }, 100);
        }}
      />
      
      {/* Pagination Dots */}
      {graphs.length > 1 && (
        <View style={styles.paginationContainer}>
          {graphs.map((graph, index) => (
            <View
              key={graph.id}
              style={[
                styles.paginationDot,
                selectedGraphIndex === index && styles.paginationDotActive,
              ]}
            />
          ))}
        </View>
      )}

      {/* Graph Selector Modal */}
      {showGraphSelector && (
        <Modal transparent animationType="fade">
          <View style={styles.filterModalOverlay}>
            <TouchableOpacity
              style={styles.filterModalBackdrop}
              activeOpacity={1}
              onPress={() => setShowGraphSelector(false)}
            />
            <View style={styles.filterModalContainer}>
              <View style={styles.filterModalHeader}>
                <Text variant="subheading">My HippoGraphs</Text>
                <TouchableOpacity onPress={() => setShowGraphSelector(false)}>
                  <Text style={styles.filterModalClose}>✕</Text>
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.filterModalList}>
                {graphs.map(graph => (
                  <View key={graph.id} style={styles.graphListItem}>
                    <TouchableOpacity
                      style={styles.graphListItemContent}
                      onPress={() => {
                        setSelectedGraphId(graph.id);
                        setShowGraphSelector(false);
                      }}>
                      <Text variant="body" style={selectedGraphId === graph.id ? styles.graphListItemTextActive : styles.graphListItemText}>
                        {graph.name}
                      </Text>
                      {selectedGraphId === graph.id && (
                        <Ionicons name="checkmark" size={20} color={theme.colors.primary} />
                      )}
                    </TouchableOpacity>
                    {graphs.length > 1 && (
                      <TouchableOpacity
                        style={styles.deleteGraphButton}
                        onPress={() => confirmDeleteGraph(graph.id, graph.name)}>
                        <Ionicons name="trash-outline" size={18} color={theme.colors.error} />
                      </TouchableOpacity>
                    )}
                  </View>
                ))}
              </ScrollView>

              <View style={styles.filterModalFooter}>
                <Button
                  title="New HippoGraph"
                  onPress={createNewGraph}
                  variant="primary"
                  size="medium"
                />
              </View>
            </View>
          </View>
        </Modal>
      )}

      {/* Date Range Preset Modal */}
      {showPresetMenu && (
        <Modal transparent animationType="fade">
          <View style={styles.filterModalOverlay}>
            <TouchableOpacity
              style={styles.filterModalBackdrop}
              activeOpacity={1}
              onPress={() => setShowPresetMenu(false)}
            />
            <View style={styles.presetMenuModal}>
              <View style={styles.filterModalHeader}>
                <Text variant="subheading">Select date range</Text>
                <TouchableOpacity onPress={() => setShowPresetMenu(false)}>
                  <Text style={styles.filterModalClose}>✕</Text>
                </TouchableOpacity>
              </View>
              <TouchableOpacity
                style={[styles.presetOption, selectedGraph.dateRangePreset === '7days' && styles.presetOptionActive]}
                onPress={() => handlePresetChange('7days')}>
                <Text style={[styles.presetOptionText, selectedGraph.dateRangePreset === '7days' && styles.presetOptionTextActive]}>
                  7 days
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.presetOption, selectedGraph.dateRangePreset === '30days' && styles.presetOptionActive]}
                onPress={() => handlePresetChange('30days')}>
                <Text style={[styles.presetOptionText, selectedGraph.dateRangePreset === '30days' && styles.presetOptionTextActive]}>
                  30 days
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.presetOption,
                  selectedGraph.dateRangePreset === '90days' && styles.presetOptionActive
                ]}
                onPress={() => handlePresetChange('90days')}>
                <Text style={[styles.presetOptionText, selectedGraph.dateRangePreset === '90days' && styles.presetOptionTextActive]}>
                  90 days
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.presetOption,
                  {borderBottomWidth: 0},
                  selectedGraph.dateRangePreset === 'all' && styles.presetOptionActive
                ]}
                onPress={() => handlePresetChange('all')}>
                <Text style={[styles.presetOptionText, selectedGraph.dateRangePreset === 'all' && styles.presetOptionTextActive]}>
                  All time
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}

      {/* Data Selection Modal (for new chart system) */}
      {selectedGraph && (
        <DataSelectionModal
          visible={showDataSelectionModal}
          eventTypes={eventTypes}
          events={events}
          dataSelection1={selectedGraph.dataSelection1}
          dataSelection2={selectedGraph.dataSelection2}
          onClose={() => {
            setShowDataSelectionModal(false);
            // Explicitly reload data when modal closes to ensure filters are applied
            setTimeout(() => {
              loadData();
            }, 100);
          }}
          onSelectionsChange={handleDataSelectionsChange}
        />
      )}

      {/* Event Type Filter Modal (for legacy system) */}
      {selectedGraph && selectedGraph.visibleEventTypeIds && (
        <EventTypeFilterModal
          visible={showFilterModal}
          eventTypes={eventTypes}
          selectedEventTypeIds={selectedGraph.visibleEventTypeIds}
          onClose={() => setShowFilterModal(false)}
          onSelectionChange={(selectedIds) => {
            updateGraph({visibleEventTypeIds: selectedIds});
          }}
          showUnitValueSelection={true}
          selectedUnitValue={selectedGraph.selectedUnitValue}
          onUnitValueChange={(unitValue) => {
            updateGraph({selectedUnitValue: unitValue});
          }}
          title="Select event types"
        />
      )}

    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.surface,
  },
  flatListContent: {
    paddingBottom: 120, // Extra padding for tab bar
  },
  graphCardWrapper: {
    width: screenWidth,
    paddingHorizontal: theme.spacing.xs,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: theme.spacing.lg,
    paddingBottom: theme.spacing.md,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  addGraphButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: theme.colors.surfaceElevated,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  graphSelectorButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.surfaceElevated,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  graphNameContainer: {
    marginBottom: theme.spacing.md,
    width: '100%',
  },
  graphNameButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    minHeight: 24,
  },
  graphNameText: {
    flex: 1,
    flexShrink: 1,
    marginRight: theme.spacing.sm,
    color: theme.colors.text,
  },
  graphNameActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    flexShrink: 0,
    flexGrow: 0,
  },
  deleteButton: {
    padding: theme.spacing.xs,
  },
  graphNameInputContainer: {
    marginBottom: 0,
  },
  graphNameInput: {
    fontSize: theme.typography.fontSize.lg,
    fontWeight: theme.typography.fontWeight.semibold,
    backgroundColor: theme.colors.surfaceElevated,
    paddingVertical: theme.spacing.sm,
    minHeight: undefined,
  },
  dataSelectionInfo: {
    marginBottom: theme.spacing.md,
  },
  dataSelectionLabel: {
    marginBottom: theme.spacing.xs,
  },
  dataSelectionTags: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    flexWrap: 'wrap',
  },
  dataSelectionTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surfaceElevated,
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    gap: theme.spacing.xs,
  },
  dataSelectionTagNumber: {
    backgroundColor: theme.colors.primary,
    color: '#FFFFFF',
    fontWeight: theme.typography.fontWeight.bold,
    width: 18,
    height: 18,
    borderRadius: 9,
    textAlign: 'center',
    lineHeight: 18,
    fontSize: 12,
  },
  dataSelectionTagText: {
    color: theme.colors.text,
  },
  filterContainer: {
    flexDirection: 'row',
    marginBottom: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  dateRangeContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  dateNavButton: {
    width: 40,
    minHeight: 44, // Match filterButton height (paddingVertical: sm * 2 + text height)
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.borderRadius.md,
    backgroundColor: theme.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingVertical: theme.spacing.sm,
  },
  filterButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: theme.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    minHeight: 44,
  },
  filterButtonText: {
    flex: 1,
  },
  filterButtonIcon: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginLeft: theme.spacing.xs,
  },
  presetMenuModal: {
    backgroundColor: theme.colors.surfaceElevated,
    borderRadius: theme.borderRadius.xl,
    width: '100%',
    maxWidth: 400,
    overflow: 'hidden',
  },
  presetOption: {
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  presetOptionActive: {
    backgroundColor: theme.colors.primary + '20',
  },
  presetOptionText: {
    fontSize: theme.typography.fontSize.md,
    color: theme.colors.text,
  },
  presetOptionTextActive: {
    color: theme.colors.primary,
    fontWeight: theme.typography.fontWeight.semibold,
  },
  typeFilterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    backgroundColor: theme.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    minWidth: 48,
  },
  cogAnimation: {
    width: 22,
    height: 22,
  },
  filterBadge: {
    position: 'absolute',
    top: -6,
    right: -6,
    backgroundColor: theme.colors.primary,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  filterBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: theme.typography.fontWeight.bold,
    lineHeight: 16,
  },
  chartCard: {
    margin: theme.spacing.md,
    marginTop: 0,
  },
  chartContainer: {
    position: 'relative',
    width: '100%',
    overflow: 'hidden', // Prevent overflow
  },
  lineGraphChartArea: {
    position: 'relative',
    overflow: 'hidden',
    // flex: 1 removed - using explicit width/height instead
  },
  lineGraphOverlay: {
    position: 'absolute',
    left: theme.spacing.xs, // Match chart padding
    // Height, top, and width are set dynamically
  },
  lineGraphXAxisContainer: {
    position: 'relative',
    // Width and height are set dynamically
  },
  lineGraphPoint: {
    position: 'absolute',
    // Size and color are set dynamically based on date range preset
  },
  lineGraphLine: {
    position: 'absolute',
    height: 2,
    transformOrigin: 'left center',
  },
  chart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'flex-start', // Use flex-start for tighter control
    height: 250,
    paddingTop: theme.spacing.xs,
    paddingBottom: theme.spacing.sm,
    paddingHorizontal: theme.spacing.xs,
    width: '100%',
  },
  barContainer: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    minWidth: 0,
  },
  barStack: {
    width: '80%',
    flexDirection: 'column',
    justifyContent: 'flex-end',
    gap: 1,
  },
  eventCirclesContainer: {
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'flex-start',
    minHeight: 20,
  },
  eventCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadows.sm,
  },
  eventCircleEmoji: {
    fontSize: 20,
    lineHeight: 24,
  },
  eventDotsContainer: {
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'flex-end',
    minHeight: 12,
    width: '100%',
  },
  eventDot: {
    // Dynamic styles applied inline (size, color, spacing)
  },
  dotStack: {
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'flex-start',
    minHeight: 20,
  },
  dot: {
    // Dynamic styles applied inline
  },
  barSegment: {
    width: '100%',
    minHeight: 4,
  },
  emptyBar: {
    width: '80%',
    height: 4,
    backgroundColor: theme.colors.border,
    borderRadius: theme.borderRadius.sm,
    opacity: 0.3,
  },
  barLabel: {
    marginTop: theme.spacing.xs,
    fontSize: 10,
    textAlign: 'center',
  },
  todayLabel: {
    color: theme.colors.primary, // Turquoise
    fontWeight: theme.typography.fontWeight.semibold,
  },
  xAxisLabels: {
    position: 'relative',
    height: 20,
    marginTop: theme.spacing.xs,
  },
  lineGraphXAxisLabels: {
    position: 'relative',
    height: 20,
    width: '100%',
  },
  lineGraphXAxisTitleContainer: {
    paddingTop: theme.spacing.xs,
    paddingLeft: theme.spacing.xs,
    alignItems: 'center',
  },
  xAxisLabelsBorder: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingTop: theme.spacing.xs,
  },
  xAxisLabel: {
    position: 'absolute',
    fontSize: 10,
    color: theme.colors.textSecondary,
    transform: [{ translateX: -20 }],
  },
  barValue: {
    marginTop: 2,
    fontWeight: theme.typography.fontWeight.semibold,
    color: theme.colors.text,
    textAlign: 'center',
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: theme.spacing.md,
    gap: theme.spacing.md,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendColor: {
    width: 12,
    height: 12,
    borderRadius: theme.borderRadius.sm,
    marginRight: theme.spacing.xs,
  },
  legendLine: {
    width: 20,
    height: 2,
    marginRight: theme.spacing.xs,
  },
  legendText: {
    color: theme.colors.textSecondary,
  },
  unitValueSelectorContainer: {
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  unitValueSelectorLabel: {
    marginBottom: theme.spacing.xs,
    color: theme.colors.textSecondary,
  },
  unitValueSelectorButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    minHeight: 44,
  },
  unitValueSelectorButtonText: {
    flex: 1,
    color: theme.colors.text,
  },
  unitValueSelected: {
    color: theme.colors.primary,
    fontWeight: theme.typography.fontWeight.semibold,
  },
  unitValueEventTypeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  unitValueEventTypeLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    flex: 1,
  },
  unitValueConfigItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    paddingLeft: theme.spacing.xxl + theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  unitValueRadioButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unitValueRadioButtonSelected: {
    borderWidth: 2,
  },
  unitValueRadioButtonInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#FFFFFF',
  },
  emptyState: {
    padding: theme.spacing.xxl,
    alignItems: 'center',
  },
  emptyText: {
    textAlign: 'center',
  },
  filterModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.lg,
  },
  filterModalBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  filterModalContainer: {
    backgroundColor: theme.colors.surfaceElevated,
    borderRadius: theme.borderRadius.xl,
    width: '100%',
    maxWidth: 400,
    maxHeight: '80%',
    overflow: 'hidden',
  },
  filterModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: theme.spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  filterModalClose: {
    fontSize: 24,
    color: theme.colors.text,
    lineHeight: 24,
  },
  filterModalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  filterModalActionButton: {
    padding: theme.spacing.xs,
  },
  filterModalList: {
    maxHeight: 400,
  },
  filterModalItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  filterModalItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  filterModalCheckbox: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterModalCheckboxPlaceholder: {
    width: 30,
    height: 30,
  },
  filterModalCheckmark: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: theme.typography.fontWeight.bold,
    lineHeight: 20,
  },
  filterModalEmoji: {
    fontSize: 20,
    lineHeight: 24,
  },
  filterModalFooter: {
    padding: theme.spacing.lg,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  graphListItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  graphListItemContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  graphListItemText: {
    color: theme.colors.text,
  },
  graphListItemTextActive: {
    color: theme.colors.primary,
    fontWeight: theme.typography.fontWeight.semibold,
  },
  deleteGraphButton: {
    padding: theme.spacing.xs,
    marginLeft: theme.spacing.sm,
  },
  paginationContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: theme.spacing.md,
    gap: theme.spacing.xs,
  },
  paginationDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: theme.colors.border,
  },
  paginationDotActive: {
    width: 24,
    backgroundColor: theme.colors.primary,
  },
  // New chart type styles
  emptyChart: {
    paddingVertical: theme.spacing.xxl,
    paddingHorizontal: theme.spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 200,
  },
  scatterPlot: {
    position: 'relative',
    marginVertical: theme.spacing.md,
  },
  scatterAxis: {
    position: 'absolute',
    backgroundColor: theme.colors.border,
  },
  scatterPoint: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  scatterAxisLabel: {
    position: 'absolute',
    fontSize: 12,
    color: theme.colors.textSecondary,
  },
  barChartContainer: {
    paddingVertical: theme.spacing.md,
  },
  barChartRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  barChartLabel: {
    width: 100,
    fontSize: 12,
    color: theme.colors.text,
    marginRight: theme.spacing.sm,
  },
  barChartBarContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  barChartBar: {
    height: 30,
    borderRadius: theme.borderRadius.sm,
  },
  barChartValue: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginLeft: theme.spacing.sm,
  },
  verticalBarChartContainer: {
    flexDirection: 'row',
    gap: 0,
    minWidth: screenWidth - (theme.spacing.xs * 2) - (theme.spacing.md * 2) - (theme.spacing.lg * 2) - 40,
  },
  yAxisContainer: {
    width: 40,
    paddingRight: 0,
    marginRight: 0,
    position: 'relative',
  },
  yAxisLabel: {
    fontSize: 10,
    color: theme.colors.textSecondary,
  },
  barChartWithAxes: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  barChartContent: {
    flex: 1,
  },
  lineGraphContent: {
    flex: 1,
    flexDirection: 'row', // Place y-axis labels and chart area side by side for line graphs
  },
  yAxisTitleContainer: {
    width: 30,
    paddingRight: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 120, // Center vertically with chart (chartHeight / 2 - 20)
  },
  yAxisTitle: {
    fontSize: 11,
    color: theme.colors.text,
    fontWeight: theme.typography.fontWeight.semibold,
    textAlign: 'center',
    transform: [{rotate: '-90deg'}],
    width: 280, // chartHeight
  },
  xAxisTitleContainer: {
    paddingTop: 0,
    marginTop: 0,
    paddingLeft: theme.spacing.xs,
    alignItems: 'center',
    paddingBottom: 0,
  },
  xAxisTitle: {
    fontSize: 11,
    color: theme.colors.text,
    fontWeight: theme.typography.fontWeight.semibold,
    textAlign: 'center',
  },
  verticalBarChartArea: {
    flex: 1,
    position: 'relative',
  },
  yAxisGrid: {
    position: 'absolute',
    left: 0,
    right: 0,
  },
  gridLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: theme.colors.border,
  },
  verticalBarsContainer: {
    flexDirection: 'row',
    alignItems: 'stretch',
    paddingHorizontal: 2,
    justifyContent: 'space-around',
    position: 'absolute',
    left: 0,
    right: 0,
  },
  verticalBarWrapper: {
    flex: 1,
    alignItems: 'center',
    marginHorizontal: theme.spacing.sm,
  },
  verticalBarContainer: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    position: 'relative',
  },
  verticalBarValueContainer: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 4,
  },
  verticalBar: {
    borderRadius: theme.borderRadius.sm,
    marginTop: 0,
  },
  verticalBarValue: {
    fontSize: 10,
    color: theme.colors.text,
    fontWeight: theme.typography.fontWeight.semibold,
    textAlign: 'center',
  },
  verticalBarLabel: {
    fontSize: 10,
    color: theme.colors.text,
    textAlign: 'center',
    marginTop: 0,
    width: '100%',
  },
  verticalBarCount: {
    fontSize: 9,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginTop: 2,
  },
});

export default GraphScreen;
