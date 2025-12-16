import AsyncStorage from '@react-native-async-storage/async-storage';
import {Event, EventType} from '../types';

const EVENTS_KEY = '@hippograph:events';
const EVENT_TYPES_KEY = '@hippograph:eventTypes';
const VISIBLE_EVENT_TYPES_KEY = '@hippograph:visibleEventTypes';
const ENABLED_EVENT_TYPES_KEY = '@hippograph:enabledEventTypes';

class StorageService {
  // Preset event types that come with the app
  private getPresetEventTypes(): EventType[] {
    return [
      {id: 'preset_1', name: 'Headache', color: '#FF6B9D', icon: '🤕', isPreset: true, valueType: 'rating'},
      {id: 'preset_2', name: 'Exercise', color: '#4ECDC4', icon: '💪', isPreset: true, valueType: 'units', unitType: 'duration'},
      {id: 'preset_3', name: 'Sleep', color: '#A78BFA', icon: '😴', isPreset: true, valueType: 'units', unitType: 'duration'},
      {id: 'preset_4', name: 'Mood', color: '#FFB84D', icon: '😊', isPreset: true, valueType: 'rating'},
      {id: 'preset_5', name: 'Water', color: '#60A5FA', icon: '💧', isPreset: true, valueType: 'units', unitType: 'volume'},
      {id: 'preset_6', name: 'Meditation', color: '#9D4EDD', icon: '🧘', isPreset: true, valueType: 'units', unitType: 'duration'},
      {id: 'preset_7', name: 'Caffeine', color: '#34D399', icon: '☕', isPreset: true, valueType: 'units', unitType: 'volume'},
      {id: 'preset_8', name: 'Stress', color: '#F472B6', icon: '😰', isPreset: true, valueType: 'rating'},
    ];
  }

  // Event Types
  async getEventTypes(): Promise<EventType[]> {
    try {
      const data = await AsyncStorage.getItem(EVENT_TYPES_KEY);
      const customTypes: EventType[] = data ? JSON.parse(data) : [];
      
      // Always merge preset types with custom types
      const presetTypes = this.getPresetEventTypes();
      return [...presetTypes, ...customTypes];
    } catch (error) {
      console.error('Error getting event types:', error);
      return this.getPresetEventTypes();
    }
  }

  async saveEventTypes(eventTypes: EventType[]): Promise<void> {
    try {
      // Only save custom event types (filter out preset types)
      const customTypes = eventTypes.filter(type => !type.isPreset);
      await AsyncStorage.setItem(EVENT_TYPES_KEY, JSON.stringify(customTypes));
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
}

export default new StorageService();

