import React, {useState, useEffect, useRef} from 'react';
import {View, StyleSheet, SectionList, TouchableOpacity, Animated, Alert} from 'react-native';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import Swipeable from 'react-native-gesture-handler/Swipeable';
import LottieView from 'lottie-react-native';
import * as Haptics from 'expo-haptics';
import {Card, Text, Button, theme} from '../design-system';
import StorageService from '../services/StorageService';
import {Event, EventType} from '../types';
import EditEventNoteModal from './EditEventNoteModal';
import CreateEventTypeModal from './CreateEventTypeModal';

interface EventsScreenProps {
  onOpenSettings?: () => void;
  playReverseAnimation?: boolean;
  onReverseAnimationComplete?: () => void;
}

const EventsScreen: React.FC<EventsScreenProps> = ({
  onOpenSettings,
  playReverseAnimation,
  onReverseAnimationComplete,
}) => {
  const [events, setEvents] = useState<Event[]>([]);
  const [eventTypes, setEventTypes] = useState<EventType[]>([]);
  const [editNoteModalVisible, setEditNoteModalVisible] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [createTypeModalVisible, setCreateTypeModalVisible] = useState(false);
  const cogAnimationRef = useRef<LottieView>(null);

  useEffect(() => {
    console.log('createTypeModalVisible changed to:', createTypeModalVisible);
  }, [createTypeModalVisible]);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (playReverseAnimation && cogAnimationRef.current) {
      // Play animation in reverse
      cogAnimationRef.current.play(24, 0);
      
      // After 150ms, call the completion callback
      setTimeout(() => {
        if (onReverseAnimationComplete) {
          onReverseAnimationComplete();
        }
      }, 150);
    }
  }, [playReverseAnimation, onReverseAnimationComplete]);

  const loadData = async () => {
    const types = await StorageService.getEventTypes();
    setEventTypes(types);
    const allEvents = await StorageService.getEvents();
    // Sort by most recent first
    const sorted = allEvents.sort((a, b) => b.timestamp - a.timestamp);
    setEvents(sorted);
  };


  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  };

  const getDayLabel = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const eventDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    
    if (eventDate.getTime() === today.getTime()) {
      return 'Today';
    }
    
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    if (eventDate.getTime() === yesterday.getTime()) {
      return 'Yesterday';
    }

    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
      year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
    });
  };

  const groupEventsByDay = (events: Event[]) => {
    const groups: { [key: string]: Event[] } = {};
    
    events.forEach(event => {
      const date = new Date(event.timestamp);
      const dayKey = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime().toString();
      
      if (!groups[dayKey]) {
        groups[dayKey] = [];
      }
      groups[dayKey].push(event);
    });

    return Object.keys(groups)
      .sort((a, b) => parseInt(b) - parseInt(a))
      .map(dayKey => ({
        title: getDayLabel(parseInt(dayKey)),
        data: groups[dayKey],
      }));
  };

  const handleEditNote = (event: Event) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedEvent(event);
    setEditNoteModalVisible(true);
  };

  const handleNoteUpdated = () => {
    loadData();
    setEditNoteModalVisible(false);
    setSelectedEvent(null);
  };

  const handleEventTypeCreated = () => {
    console.log('handleEventTypeCreated called');
    loadData();
    setCreateTypeModalVisible(false);
  };

  const handleRequestCreateType = () => {
    console.log('handleRequestCreateType called, setting createTypeModalVisible to true');
    setCreateTypeModalVisible(true);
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

  const getEventTypeEmoji = (typeId: string) => {
    const eventType = eventTypes.find(et => et.id === typeId);
    return eventType?.icon || '📝';
  };

  const formatEventValue = (event: Event): string | null => {
    const eventType = eventTypes.find(et => et.id === event.typeId);
    if (!event.value || !eventType?.valueType || eventType.valueType === 'none') {
      return null;
    }
    
    if (eventType.valueType === 'units' && event.unitType) {
      // Special formatting for duration
      if (event.unitType === 'duration') {
        const totalMinutes = parseFloat(event.value.toString());
        const hours = Math.floor(totalMinutes / 60);
        const minutes = Math.floor(totalMinutes % 60);
        const seconds = Math.round((totalMinutes % 1) * 60);
        
        const parts = [];
        if (hours > 0) parts.push(`${hours}h`);
        if (minutes > 0) parts.push(`${minutes}m`);
        if (seconds > 0) parts.push(`${seconds}s`);
        
        return parts.length > 0 ? parts.join(' ') : '0s';
      }
      
      return `${event.value} ${event.unitType}`;
    }
    
    return event.value.toString();
  };

  const handleSettingsPress = () => {
    if (cogAnimationRef.current) {
      // Play the animation for 150ms
      cogAnimationRef.current.play();
      
      // After 150ms, open settings
      setTimeout(() => {
        if (onOpenSettings) {
          onOpenSettings();
        }
      }, 150);
    } else if (onOpenSettings) {
      // Fallback if ref is not available
      onOpenSettings();
    }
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
        <View>
          <Text variant="heading">Events</Text>
          
        </View>
        <TouchableOpacity
          onPress={handleSettingsPress}
          style={styles.settingsButton}>
          <LottieView
            ref={cogAnimationRef}
            source={require('../../assets/animations/gear-spin.json')}
            loop={false}
            autoPlay={false}
            style={styles.cogAnimation}
          />
        </TouchableOpacity>
      </View>

      {/* Recorded Events Section */}
      <View style={styles.eventsSection}>
       
        <SectionList
          sections={groupEventsByDay(events)}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.list}
          renderSectionHeader={({section: {title}}) => (
            <View style={styles.dayHeader}>
              <Text variant="body" bold color="textSecondary">
                {title}
              </Text>
            </View>
          )}
          renderItem={({item}) => (
            <Swipeable
              renderRightActions={(progress, dragX) =>
                renderRightActions(progress, dragX, item)
              }
              overshootRight={false}
              friction={1.5}
              rightThreshold={40}>
              <View
                style={[
                  styles.eventCardWrapper,
                  {borderLeftColor: getEventTypeColor(item.typeId)},
                ]}>
                <Card
                  padding="md"
                  style={styles.eventCard}
                  onPress={() => handleEditNote(item)}>
                  <View style={styles.eventRow}>
                    <Text style={styles.emoji}>{getEventTypeEmoji(item.typeId)}</Text>
                    <View style={styles.eventContent}>
                      <View style={styles.eventHeader}>
                        <Text variant="body" bold>
                          {getEventTypeName(item.typeId)}
                        </Text>
                      </View>
                      <Text variant="caption" color="textSecondary" style={styles.dateTime}>
                        {formatTime(item.timestamp)}
                      </Text>
                      {formatEventValue(item) && (
                        <Text variant="body" bold style={styles.eventValue}>
                          {formatEventValue(item)}
                        </Text>
                      )}
                      {item.note && (
                        <Text variant="body" color="textSecondary" style={styles.note}>
                          {item.note}
                        </Text>
                      )}
                      
                    </View>
                    <Text style={styles.chevron}>›</Text>
                  </View>
                </Card>
              </View>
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

      {selectedEvent && (
        <EditEventNoteModal
          visible={editNoteModalVisible && !createTypeModalVisible}
          event={selectedEvent}
          onClose={() => {
            setEditNoteModalVisible(false);
            setSelectedEvent(null);
          }}
          onNoteUpdated={handleNoteUpdated}
          onRequestCreateType={handleRequestCreateType}
        />
      )}

      <CreateEventTypeModal
        visible={createTypeModalVisible}
        onClose={() => {
          console.log('CreateEventTypeModal closing');
          setCreateTypeModalVisible(false);
        }}
        onEventTypeCreated={handleEventTypeCreated}
      />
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
    paddingBottom: theme.spacing.xs,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  settingsButton: {
    padding: theme.spacing.sm,
  },
  cogAnimation: {
    width: 32,
    height: 32,
  },
  eventsSection: {
    flex: 1,
    paddingHorizontal: theme.spacing.lg,
  },
  sectionTitle: {
    marginBottom: theme.spacing.sm,
  },
  list: {
    paddingTop: 0,
    paddingBottom: 120, // Extra padding for tab bar
  },
  dayHeader: {
    paddingVertical: theme.spacing.sm,
    paddingTop: theme.spacing.xs,
    backgroundColor: theme.colors.surface,
  },
  eventCardWrapper: {
    marginBottom: theme.spacing.md,
    borderLeftWidth: 4,
    borderRadius: theme.borderRadius.lg,
    overflow: 'hidden',
  },
  eventCard: {
  },
  eventRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  emoji: {
    fontSize: 28,
    marginRight: theme.spacing.md,
    lineHeight: 32,
  },
  eventContent: {
    flex: 1,
    marginRight: theme.spacing.sm,
  },
  eventHeader: {
    marginBottom: theme.spacing.xs,
  },
  chevron: {
    fontSize: 24,
    color: theme.colors.textTertiary,
    fontWeight: '300',
    alignSelf: 'center',
  },
  dateTime: {
    marginBottom: theme.spacing.xs,
  },
  eventValue: {
    marginTop: theme.spacing.xs,
    color: theme.colors.primary,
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
    marginRight: theme.spacing.md,
    marginLeft: theme.spacing.sm,
  },
  deleteButton: {
    backgroundColor: theme.colors.error,
    justifyContent: 'center',
    alignItems: 'center',
    width: 100,
    height: '100%',
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.md,
  },
  deleteButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: theme.typography.fontSize.md,
  },
});

export default EventsScreen;

