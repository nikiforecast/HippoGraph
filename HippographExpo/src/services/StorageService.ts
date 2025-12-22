import AsyncStorage from '@react-native-async-storage/async-storage';
import {Event, EventType, Graph, ValueConfig} from '../types';

const EVENTS_KEY = '@hippograph:events';
const EVENT_TYPES_KEY = '@hippograph:eventTypes';
const VISIBLE_EVENT_TYPES_KEY = '@hippograph:visibleEventTypes';
const ENABLED_EVENT_TYPES_KEY = '@hippograph:enabledEventTypes';
const PRESET_CUSTOMIZATIONS_KEY = '@hippograph:presetCustomizations';
const GRAPHS_KEY = '@hippograph:graphs';

class StorageService {
  // Preset event types that come with the app
  private getPresetEventTypes(): EventType[] {
    return [
      {
        id: 'preset_2',
        name: 'Exercise',
        color: '#4ECDC4',
        icon: '💪',
        isPreset: true,
        valueConfigs: [
          {
            id: 'preset_2_duration',
            label: 'Duration',
            valueType: 'units',
            unitType: 'duration',
            specificUnit: 'minutes',
            showInList: true, // First value - visible
          },
        ],
      },
      {
        id: 'preset_5',
        name: 'Water consumption',
        color: '#60A5FA',
        icon: '💧',
        isPreset: true,
        valueConfigs: [
          {
            id: 'preset_5_volume',
            label: 'Millilitres (ml)',
            valueType: 'units',
            unitType: 'volume',
            specificUnit: 'ml',
            showInList: true, // First value - visible
          },
        ],
      },
      {
        id: 'preset_1',
        name: 'Headache',
        color: '#FF6B9D',
        icon: '🤕',
        isPreset: true,
        valueConfigs: [
          {
            id: 'preset_1_rating',
            label: 'Rating (Stars 1-5)',
            valueType: 'rating',
            ratingSubType: 'stars',
            showInList: true, // First value - visible
          },
        ],
      },
      {
        id: 'preset_3',
        name: 'Sleep',
        color: '#A78BFA',
        icon: '😴',
        isPreset: true,
        valueConfigs: [
          {
            id: 'preset_3_duration',
            label: 'Duration',
            valueType: 'units',
            unitType: 'duration',
            specificUnit: 'hours',
            showInList: true, // First value - visible
          },
        ],
      },
      {
        id: 'preset_4',
        name: 'Mood',
        color: '#FFB84D',
        icon: '😊',
        isPreset: true,
        valueConfigs: [
          {
            id: 'preset_4_rating',
            label: 'Rating (Stars 1-5)',
            valueType: 'rating',
            ratingSubType: 'stars',
            showInList: true, // First value - visible
          },
        ],
      },
      {
        id: 'preset_6',
        name: 'Meditation',
        color: '#9D4EDD',
        icon: '🧘',
        isPreset: true,
        valueConfigs: [
          {
            id: 'preset_6_duration',
            label: 'Duration',
            valueType: 'units',
            unitType: 'duration',
            specificUnit: 'minutes',
            showInList: true, // First value - visible
          },
        ],
      },
      {
        id: 'preset_7',
        name: 'Caffeine',
        color: '#34D399',
        icon: '☕',
        isPreset: true,
        valueConfigs: [
          {
            id: 'preset_7_volume',
            label: 'Millilitres (ml)',
            valueType: 'units',
            unitType: 'volume',
            specificUnit: 'ml',
            showInList: true, // First value - visible
          },
        ],
      },
      {
        id: 'preset_8',
        name: 'Stress',
        color: '#F472B6',
        icon: '😰',
        isPreset: true,
        valueConfigs: [
          {
            id: 'preset_8_rating',
            label: 'Rating (Stars 1-5)',
            valueType: 'rating',
            ratingSubType: 'stars',
            showInList: true, // First value - visible
          },
        ],
      },
      {
        id: 'preset_running',
        name: 'Run',
        color: '#FF6B6B',
        icon: '🏃',
        isPreset: true,
        valueConfigs: [
          {
            id: 'preset_running_distance',
            label: 'Distance',
            valueType: 'units',
            unitType: 'distance',
            specificUnit: 'km',
            showInList: true, // First value - visible
          },
          {
            id: 'preset_running_moving_time',
            label: 'Moving time',
            valueType: 'units',
            unitType: 'duration',
            specificUnit: 'minutes',
            showInList: true, // Second value - visible
          },
          {
            id: 'preset_running_pace',
            label: 'Average pace',
            valueType: 'units',
            unitType: 'speed',
            specificUnit: 'min_per_km',
            showInList: true, // Third value - visible
          },
          {
            id: 'preset_running_elapsed_time',
            label: 'Elapsed time',
            valueType: 'units',
            unitType: 'duration',
            specificUnit: 'minutes',
            showInList: false, // Fourth value - hidden by default
          },
          {
            id: 'preset_running_elevation',
            label: 'Elevation gain',
            valueType: 'units',
            unitType: 'measurements',
            specificUnit: 'metres',
            showInList: false,
          },
          {
            id: 'preset_running_avg_speed',
            label: 'Average speed',
            valueType: 'custom',
            customValueConfig: {
              selectionType: 'number',
            },
            showInList: false,
          },
          {
            id: 'preset_running_max_speed',
            label: 'Max speed',
            valueType: 'custom',
            customValueConfig: {
              selectionType: 'number',
            },
            showInList: false,
          },
          {
            id: 'preset_running_cadence',
            label: 'Average cadence',
            valueType: 'custom',
            customValueConfig: {
              selectionType: 'number',
            },
            showInList: false,
          },
          {
            id: 'preset_running_avg_hr',
            label: 'Average heart rate',
            valueType: 'custom',
            customValueConfig: {
              selectionType: 'number',
            },
            showInList: false,
          },
          {
            id: 'preset_running_max_hr',
            label: 'Max heart rate',
            valueType: 'custom',
            customValueConfig: {
              selectionType: 'number',
            },
            showInList: false,
          },
          {
            id: 'preset_running_calories',
            label: 'Calories',
            valueType: 'custom',
            customValueConfig: {
              selectionType: 'number',
            },
            showInList: false,
          },
        ],
      },
      {
        id: 'preset_cycling',
        name: 'Cycling',
        color: '#4ECDC4',
        icon: '🚴',
        isPreset: true,
        valueConfigs: [
          {
            id: 'preset_cycling_distance',
            label: 'Distance (km)',
            valueType: 'units',
            unitType: 'distance',
            specificUnit: 'km',
            showInList: true, // First value - visible
          },
          {
            id: 'preset_cycling_duration',
            label: 'Duration',
            valueType: 'units',
            unitType: 'duration',
            specificUnit: 'minutes',
            showInList: true, // Second value - visible
          },
          {
            id: 'preset_cycling_pace',
            label: 'Pace',
            valueType: 'units',
            unitType: 'speed',
            specificUnit: 'min_per_km',
            showInList: true, // Third value - visible
          },
        ],
      },
    ];
  }

  // Convert legacy preset event type to new valueConfigs format
  private convertLegacyPresetToValueConfigs(preset: EventType): EventType {
    // If it already has valueConfigs, return as-is
    if (preset.valueConfigs && preset.valueConfigs.length > 0) {
      return preset;
    }
    
    // Convert legacy format to valueConfigs
    const valueConfigs: ValueConfig[] = [];
    
    if (preset.valueType === 'rating') {
      valueConfigs.push({
        id: `${preset.id}_rating`,
        label: 'Rating (Stars 1-5)',
        valueType: 'rating',
        ratingSubType: 'stars',
      });
    } else if (preset.valueType === 'units' && preset.unitType) {
      if (preset.unitType === 'duration') {
        // Default to minutes for duration
        valueConfigs.push({
          id: `${preset.id}_duration`,
          label: 'Duration',
          valueType: 'units',
          unitType: 'duration',
          specificUnit: (preset.specificUnit as 'seconds' | 'minutes' | 'hours') || 'minutes',
        });
      } else if (preset.unitType === 'volume') {
        valueConfigs.push({
          id: `${preset.id}_volume`,
          label: preset.specificUnit === 'litres' ? 'Litres (L)' : 'Millilitres (ml)',
          valueType: 'units',
          unitType: 'volume',
          specificUnit: (preset.specificUnit as 'ml' | 'litres') || 'ml',
        });
      } else {
        // For other unit types, use the unitType as label
        const unitLabel = preset.unitType.charAt(0).toUpperCase() + preset.unitType.slice(1);
        valueConfigs.push({
          id: `${preset.id}_${preset.unitType}`,
          label: unitLabel,
          valueType: 'units',
          unitType: preset.unitType,
          specificUnit: preset.specificUnit,
        });
      }
    }
    
    return {
      ...preset,
      valueConfigs: valueConfigs.length > 0 ? valueConfigs : undefined,
    };
  }

  // Event Types
  async getEventTypes(): Promise<EventType[]> {
    try {
      const data = await AsyncStorage.getItem(EVENT_TYPES_KEY);
      const customTypes: EventType[] = data ? JSON.parse(data) : [];
      
      // Get preset customizations
      const customizationsData = await AsyncStorage.getItem(PRESET_CUSTOMIZATIONS_KEY);
      const presetCustomizations: Record<string, Partial<EventType>> = customizationsData ? JSON.parse(customizationsData) : {};
      
      // Always merge preset types with custom types, applying customizations
      const presetTypes = this.getPresetEventTypes().map(preset => {
        const customization = presetCustomizations[preset.id];
        if (customization) {
          const merged = {...preset, ...customization};
          // Convert legacy format if needed
          return this.convertLegacyPresetToValueConfigs(merged);
        }
        return preset;
      });
      
      return [...presetTypes, ...customTypes];
    } catch (error) {
      console.error('Error getting event types:', error);
      return this.getPresetEventTypes();
    }
  }

  async saveEventTypes(eventTypes: EventType[]): Promise<void> {
    try {
      // Separate preset types and custom types
      const presetTypes: EventType[] = [];
      const customTypes: EventType[] = [];
      const presetCustomizations: Record<string, Partial<EventType>> = {};
      
      eventTypes.forEach(type => {
        if (type.isPreset) {
          presetTypes.push(type);
          // Store only the customizable fields for preset types
          presetCustomizations[type.id] = {
            name: type.name,
            color: type.color,
            icon: type.icon,
            valueConfigs: type.valueConfigs,
          };
        } else {
          customTypes.push(type);
        }
      });
      
      // Save custom types
      await AsyncStorage.setItem(EVENT_TYPES_KEY, JSON.stringify(customTypes));
      
      // Save preset customizations
      await AsyncStorage.setItem(PRESET_CUSTOMIZATIONS_KEY, JSON.stringify(presetCustomizations));
    } catch (error) {
      console.error('Error saving event types:', error);
      throw error;
    }
  }

  async addEventType(eventType: EventType): Promise<void> {
    const eventTypes = await this.getEventTypes();
    eventTypes.push(eventType);
    await this.saveEventTypes(eventTypes);
  }

  async updateEventType(eventType: EventType): Promise<void> {
    const eventTypes = await this.getEventTypes();
    const index = eventTypes.findIndex(et => et.id === eventType.id);
    if (index !== -1) {
      eventTypes[index] = eventType;
      await this.saveEventTypes(eventTypes);
    }
  }

  async deleteEventType(id: string): Promise<void> {
    const eventTypes = await this.getEventTypes();
    const filtered = eventTypes.filter(et => et.id !== id);
    await this.saveEventTypes(filtered);
  }

  // Events
  async getEvents(): Promise<Event[]> {
    try {
      const data = await AsyncStorage.getItem(EVENTS_KEY);
      if (data) {
        return JSON.parse(data);
      }
      return [];
    } catch (error) {
      console.error('Error getting events:', error);
      return [];
    }
  }

  async saveEvents(events: Event[]): Promise<void> {
    try {
      await AsyncStorage.setItem(EVENTS_KEY, JSON.stringify(events));
    } catch (error) {
      console.error('Error saving events:', error);
      throw error;
    }
  }

  async addEvent(event: Event): Promise<void> {
    const events = await this.getEvents();
    events.push(event);
    await this.saveEvents(events);
  }

  async getEventsByTimeRange(start: number, end: number): Promise<Event[]> {
    const events = await this.getEvents();
    return events.filter(
      event => event.timestamp >= start && event.timestamp <= end,
    );
  }

  // Visible Event Types Filter
  async getVisibleEventTypes(): Promise<string[] | null> {
    try {
      const data = await AsyncStorage.getItem(VISIBLE_EVENT_TYPES_KEY);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.error('Error getting visible event types:', error);
      return null;
    }
  }

  async saveVisibleEventTypes(visibleTypeIds: string[]): Promise<void> {
    try {
      await AsyncStorage.setItem(VISIBLE_EVENT_TYPES_KEY, JSON.stringify(visibleTypeIds));
    } catch (error) {
      console.error('Error saving visible event types:', error);
      throw error;
    }
  }

  // Enabled Event Types (for Record modal)
  async getEnabledEventTypes(): Promise<string[] | null> {
    try {
      const data = await AsyncStorage.getItem(ENABLED_EVENT_TYPES_KEY);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.error('Error getting enabled event types:', error);
      return null;
    }
  }

  async saveEnabledEventTypes(enabledTypeIds: string[]): Promise<void> {
    try {
      await AsyncStorage.setItem(ENABLED_EVENT_TYPES_KEY, JSON.stringify(enabledTypeIds));
    } catch (error) {
      console.error('Error saving enabled event types:', error);
      throw error;
    }
  }

  // Graphs
  async getGraphs(): Promise<Graph[]> {
    try {
      const data = await AsyncStorage.getItem(GRAPHS_KEY);
      if (data) {
        return JSON.parse(data);
      }
      return [];
    } catch (error) {
      console.error('Error getting graphs:', error);
      return [];
    }
  }

  async saveGraphs(graphs: Graph[]): Promise<void> {
    try {
      await AsyncStorage.setItem(GRAPHS_KEY, JSON.stringify(graphs));
    } catch (error) {
      console.error('Error saving graphs:', error);
      throw error;
    }
  }

  async addGraph(graph: Graph): Promise<void> {
    const graphs = await this.getGraphs();
    graphs.push(graph);
    await this.saveGraphs(graphs);
  }

  async updateGraph(graph: Graph): Promise<void> {
    const graphs = await this.getGraphs();
    const index = graphs.findIndex(g => g.id === graph.id);
    if (index !== -1) {
      graphs[index] = {...graph, updatedAt: Date.now()};
      await this.saveGraphs(graphs);
    }
  }

  async deleteGraph(id: string): Promise<void> {
    const graphs = await this.getGraphs();
    const filtered = graphs.filter(g => g.id !== id);
    await this.saveGraphs(filtered);
  }

  async clearAllData(): Promise<void> {
    // Clear all data except preset customizations (which will be reset to defaults)
    await AsyncStorage.multiRemove([
      EVENTS_KEY,
      EVENT_TYPES_KEY,
      VISIBLE_EVENT_TYPES_KEY,
      ENABLED_EVENT_TYPES_KEY,
      PRESET_CUSTOMIZATIONS_KEY,
      GRAPHS_KEY,
    ]);
  }
}

export default new StorageService();

