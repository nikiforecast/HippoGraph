import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import StorageService from '../services/StorageService';
import {EventType, Event} from '../types';
import EventButton from '../components/EventButton';

const HomeScreen = () => {
  const [eventTypes, setEventTypes] = useState<EventType[]>([]);
  const [recentEvents, setRecentEvents] = useState<Event[]>([]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const types = await StorageService.getEventTypes();
    setEventTypes(types);
    const events = await StorageService.getEvents();
    // Get last 10 events
    const sorted = events.sort((a, b) => b.timestamp - a.timestamp);
    setRecentEvents(sorted.slice(0, 10));
  };

  const handleEventPress = async (eventType: EventType) => {
    const newEvent: Event = {
      id: Date.now().toString(),
      typeId: eventType.id,
      timestamp: Date.now(),
    };

    try {
      await StorageService.addEvent(newEvent);
      await loadData();
    } catch (error) {
      Alert.alert('Error', 'Failed to record event');
    }
  };

  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    return date.toLocaleDateString();
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}>
        <Text style={styles.title}>Record Events</Text>
        <Text style={styles.subtitle}>
          Tap a button to record an event
        </Text>

        <View style={styles.buttonGrid}>
          {eventTypes.map(eventType => (
            <EventButton
              key={eventType.id}
              eventType={eventType}
              onPress={() => handleEventPress(eventType)}
            />
          ))}
        </View>

        {eventTypes.length === 0 && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>
              No event types configured.{'\n'}
              Go to Configure to add events.
            </Text>
          </View>
        )}

        {recentEvents.length > 0 && (
          <View style={styles.recentSection}>
            <Text style={styles.sectionTitle}>Recent Events</Text>
            {recentEvents.map(event => {
              const eventType = eventTypes.find(et => et.id === event.typeId);
              return (
                <View key={event.id} style={styles.recentItem}>
                  <View
                    style={[
                      styles.colorDot,
                      {backgroundColor: eventType?.color || '#999'},
                    ]}
                  />
                  <View style={styles.recentItemContent}>
                    <Text style={styles.recentItemName}>
                      {eventType?.name || 'Unknown'}
                    </Text>
                    <Text style={styles.recentItemTime}>
                      {formatTime(event.timestamp)}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginBottom: 24,
  },
  buttonGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 32,
  },
  emptyState: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
    textAlign: 'center',
  },
  recentSection: {
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333',
    marginBottom: 16,
  },
  recentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  colorDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 12,
  },
  recentItemContent: {
    flex: 1,
  },
  recentItemName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
  },
  recentItemTime: {
    fontSize: 14,
    color: '#999',
    marginTop: 2,
  },
});

export default HomeScreen;

