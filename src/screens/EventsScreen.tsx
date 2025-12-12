import React, {useState, useEffect} from 'react';
import {View, StyleSheet, FlatList, TouchableOpacity} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Card, Text, Button, theme} from '../design-system';
import StorageService from '../services/StorageService';
import {Event, EventType} from '../types';
import CreateEventTypeModal from './CreateEventTypeModal';

const EventsScreen = () => {
  const [events, setEvents] = useState<Event[]>([]);
  const [eventTypes, setEventTypes] = useState<EventType[]>([]);
  const [createModalVisible, setCreateModalVisible] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const types = await StorageService.getEventTypes();
    setEventTypes(types);
    const allEvents = await StorageService.getEvents();
    // Sort by most recent first
    const sorted = allEvents.sort((a, b) => b.timestamp - a.timestamp);
    setEvents(sorted);
  };

  const handleEventTypeCreated = () => {
    loadData();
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

  const getEventTypeName = (typeId: string) => {
    const eventType = eventTypes.find(et => et.id === typeId);
    return eventType?.name || 'Unknown';
  };

  const getEventTypeColor = (typeId: string) => {
    const eventType = eventTypes.find(et => et.id === typeId);
    return eventType?.color || theme.colors.textTertiary;
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text variant="heading">Events</Text>
        <Text variant="body" color="textSecondary">
          Your recorded events
        </Text>
      </View>

      {/* Event Types Section */}
      <View style={styles.eventTypesSection}>
        <View style={styles.sectionHeader}>
          <Text variant="subheading">Event types</Text>
          <TouchableOpacity
            onPress={() => setCreateModalVisible(true)}
            style={styles.addButton}>
            <Text variant="label" color="primary">
              + Add
            </Text>
          </TouchableOpacity>
        </View>
        <View style={styles.eventTypesContainer}>
          {eventTypes.length > 0 ? (
            eventTypes.map(type => (
              <Card
                key={type.id}
                elevated
                padding="sm"
                style={styles.eventTypeCard}>
                <View style={styles.eventTypeRow}>
                  <View
                    style={[
                      styles.colorDot,
                      {backgroundColor: type.color},
                    ]}
                  />
                  <Text variant="body">{type.name}</Text>
                </View>
              </Card>
            ))
          ) : (
            <Card elevated padding="md" style={styles.emptyTypesCard}>
              <Text variant="body" color="textSecondary" style={styles.emptyText}>
                No event types yet.{'\n'}Create one to start tracking events!
              </Text>
            </Card>
          )}
        </View>
      </View>

      {/* Recorded Events Section */}
      <View style={styles.eventsSection}>
        <Text variant="subheading" style={styles.sectionTitle}>
          Recent events
        </Text>
        <FlatList
          data={events}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.list}
          renderItem={({item}) => (
            <Card elevated padding="md" style={styles.eventCard}>
              <View style={styles.eventRow}>
                <View
                  style={[
                    styles.colorDot,
                    {backgroundColor: getEventTypeColor(item.typeId)},
                  ]}
                />
                <View style={styles.eventContent}>
                  <Text variant="body" bold>
                    {getEventTypeName(item.typeId)}
                  </Text>
                  <Text variant="caption" color="textSecondary">
                    {formatTime(item.timestamp)}
                  </Text>
                </View>
              </View>
            </Card>
          )}
          ListEmptyComponent={
            <Card elevated padding="lg" style={styles.emptyCard}>
              <Text variant="body" color="textSecondary" style={styles.emptyText}>
                No events recorded yet.{'\n'}Tap the + button to record your first event!
              </Text>
            </Card>
          }
        />
      </View>

      <CreateEventTypeModal
        visible={createModalVisible}
        onClose={() => setCreateModalVisible(false)}
        onEventTypeCreated={handleEventTypeCreated}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.surface,
  },
  header: {
    padding: theme.spacing.lg,
    paddingBottom: theme.spacing.md,
  },
  eventTypesSection: {
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  addButton: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
  },
  eventTypesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  eventTypeCard: {
    marginBottom: theme.spacing.sm,
  },
  eventTypeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  emptyTypesCard: {
    width: '100%',
  },
  eventsSection: {
    flex: 1,
    paddingHorizontal: theme.spacing.lg,
  },
  sectionTitle: {
    marginBottom: theme.spacing.sm,
  },
  list: {
    paddingTop: theme.spacing.sm,
    paddingBottom: theme.spacing.lg,
  },
  eventCard: {
    marginBottom: theme.spacing.md,
  },
  eventRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  colorDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: theme.spacing.md,
  },
  eventContent: {
    flex: 1,
  },
  emptyCard: {
    marginTop: theme.spacing.md,
  },
  emptyText: {
    textAlign: 'center',
  },
});

export default EventsScreen;

