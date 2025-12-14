import React, {useState, useEffect, useRef} from 'react';
import {View, StyleSheet, FlatList, TouchableOpacity, Animated, Alert} from 'react-native';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import Swipeable from 'react-native-gesture-handler/Swipeable';
import {Card, Text, Button, theme} from '../design-system';
import StorageService from '../services/StorageService';
import {Event, EventType} from '../types';
import CreateEventTypeModal from './CreateEventTypeModal';
import EditEventNoteModal from './EditEventNoteModal';

const EventsScreen = () => {
  const [events, setEvents] = useState<Event[]>([]);
  const [eventTypes, setEventTypes] = useState<EventType[]>([]);
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [editNoteModalVisible, setEditNoteModalVisible] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);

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

  const formatDateTime = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const eventDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    
    const timeStr = date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });

    if (eventDate.getTime() === today.getTime()) {
      return `Today at ${timeStr}`;
    }
    
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    if (eventDate.getTime() === yesterday.getTime()) {
      return `Yesterday at ${timeStr}`;
    }

    const dateStr = date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
    });
    
    return `${dateStr} at ${timeStr}`;
  };

  const handleEditNote = (event: Event) => {
    setSelectedEvent(event);
    setEditNoteModalVisible(true);
  };

  const handleNoteUpdated = () => {
    loadData();
    setEditNoteModalVisible(false);
    setSelectedEvent(null);
  };

  const handleDeleteEvent = async (eventId: string) => {
    Alert.alert(
      'Delete Event',
      'Are you sure you want to delete this event?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const allEvents = await StorageService.getEvents();
              const updatedEvents = allEvents.filter(e => e.id !== eventId);
              await StorageService.saveEvents(updatedEvents);
              loadData();
            } catch (error) {
              console.error('Error deleting event:', error);
            }
          },
        },
      ],
    );
  };

  const getEventTypeName = (typeId: string) => {
    const eventType = eventTypes.find(et => et.id === typeId);
    return eventType?.name || 'Unknown';
  };

  const getEventTypeColor = (typeId: string) => {
    const eventType = eventTypes.find(et => et.id === typeId);
    return eventType?.color || theme.colors.textTertiary;
  };

  const renderRightActions = (
    progress: Animated.AnimatedInterpolation<number>,
    dragX: Animated.AnimatedInterpolation<number>,
    item: Event,
  ) => {
    const trans = dragX.interpolate({
      inputRange: [-100, 0],
      outputRange: [0, 100],
      extrapolate: 'clamp',
    });

    return (
      <Animated.View
        style={[
          styles.deleteButtonContainer,
          {
            transform: [{translateX: trans}],
          },
        ]}>
        <TouchableOpacity
          style={styles.deleteButton}
          onPress={() => handleDeleteEvent(item.id)}>
          <Text style={styles.deleteButtonText}>Delete</Text>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  return (
    <GestureHandlerRootView style={styles.container}>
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
            <Card padding="md" style={styles.emptyTypesCard}>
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
            <Swipeable
              renderRightActions={(progress, dragX) =>
                renderRightActions(progress, dragX, item)
              }
              overshootRight={false}
              friction={2}>
              <Card
                padding="md"
                style={styles.eventCard}
                elevated
                onPress={() => handleEditNote(item)}>
                <View style={styles.eventRow}>
                  <View
                    style={[
                      styles.colorDot,
                      {backgroundColor: getEventTypeColor(item.typeId)},
                    ]}
                  />
                  <View style={styles.eventContent}>
                    <View style={styles.eventHeader}>
                      <Text variant="body" bold>
                        {getEventTypeName(item.typeId)}
                      </Text>
                    </View>
                    <Text variant="caption" color="textSecondary" style={styles.dateTime}>
                      {formatDateTime(item.timestamp)}
                    </Text>
                    {item.note && (
                      <Text variant="body" color="textSecondary" style={styles.note}>
                        {item.note}
                      </Text>
                    )}
                    {!item.note && (
                      <Text variant="caption" color="textTertiary" style={styles.addNoteHint}>
                        Tap to add a note
                      </Text>
                    )}
                  </View>
                </View>
              </Card>
            </Swipeable>
          )}
          ListEmptyComponent={
            <Card padding="lg" style={styles.emptyCard}>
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

      {selectedEvent && (
        <EditEventNoteModal
          visible={editNoteModalVisible}
          event={selectedEvent}
          onClose={() => {
            setEditNoteModalVisible(false);
            setSelectedEvent(null);
          }}
          onNoteUpdated={handleNoteUpdated}
        />
      )}
    </GestureHandlerRootView>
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
  eventHeader: {
    marginBottom: theme.spacing.xs,
  },
  dateTime: {
    marginBottom: theme.spacing.xs,
  },
  note: {
    marginTop: theme.spacing.xs,
    fontStyle: 'italic',
  },
  addNoteHint: {
    marginTop: theme.spacing.xs,
    fontStyle: 'italic',
  },
  emptyCard: {
    marginTop: theme.spacing.md,
  },
  emptyText: {
    textAlign: 'center',
  },
  deleteButtonContainer: {
    justifyContent: 'center',
    alignItems: 'flex-end',
    marginBottom: theme.spacing.md,
  },
  deleteButton: {
    backgroundColor: theme.colors.error,
    justifyContent: 'center',
    alignItems: 'center',
    width: 80,
    height: '100%',
    borderTopRightRadius: theme.borderRadius.md,
    borderBottomRightRadius: theme.borderRadius.md,
  },
  deleteButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: theme.typography.fontSize.md,
  },
});

export default EventsScreen;

