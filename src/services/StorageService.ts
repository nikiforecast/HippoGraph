import AsyncStorage from '@react-native-async-storage/async-storage';
import {Event, EventType} from '../types';

const EVENTS_KEY = '@hippograph:events';
const EVENT_TYPES_KEY = '@hippograph:eventTypes';

class StorageService {
  // Event Types
  async getEventTypes(): Promise<EventType[]> {
    try {
      const data = await AsyncStorage.getItem(EVENT_TYPES_KEY);
      if (data) {
        return JSON.parse(data);
      }
      // Default event types
      return [
        {id: '1', name: 'Headache', color: '#FF6B6B'},
        {id: '2', name: 'Exercise', color: '#4ECDC4'},
        {id: '3', name: 'Sleep', color: '#45B7D1'},
        {id: '4', name: 'Mood', color: '#FFA07A'},
      ];
    } catch (error) {
      console.error('Error getting event types:', error);
      return [];
    }
  }

  async saveEventTypes(eventTypes: EventType[]): Promise<void> {
    try {
      await AsyncStorage.setItem(EVENT_TYPES_KEY, JSON.stringify(eventTypes));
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
}

export default new StorageService();

