import React, {useState, useEffect, useRef, useMemo} from 'react';
import {View, StyleSheet, SectionList, TouchableOpacity, Animated, Alert, ScrollView} from 'react-native';
import {GestureHandlerRootView, GestureDetector, Gesture} from 'react-native-gesture-handler';
import {runOnJS} from 'react-native-reanimated';
import Swipeable from 'react-native-gesture-handler/Swipeable';
import CalendarGrid from '../components/CalendarGrid';
import EventTypeFilterModal from '../components/EventTypeFilterModal';
import LottieView from 'lottie-react-native';
import * as Haptics from 'expo-haptics';
import {Card, Text, Button, theme, Tabs} from '../design-system';
import StorageService from '../services/StorageService';
import {Event, EventType} from '../types';
import EditEventNoteModal from './EditEventNoteModal';
import CreateEventTypeModal from './CreateEventTypeModal';
import {Ionicons} from '@expo/vector-icons';
import {PlusIcon} from '../components/PlusIcon';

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
  const [viewType, setViewType] = useState<'list' | 'calendar'>('list');
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [currentCalendarDate, setCurrentCalendarDate] = useState(new Date());
  const [calendarViewMode, setCalendarViewMode] = useState<'monthly' | 'weekly'>('monthly');
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [visibleEventTypeIds, setVisibleEventTypeIds] = useState<string[]>([]);
  const cogAnimationRef = useRef<LottieView>(null);
  const lastEventCountRef = useRef<number>(0);

  // Initial load
  useEffect(() => {
    loadData();
  }, []);

  // Poll for changes every 2 seconds to detect imported events
  useEffect(() => {
    const interval = setInterval(async () => {
      const allEvents = await StorageService.getEvents();
      if (allEvents.length !== lastEventCountRef.current) {
    loadData();
      }
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    // Initialize visible event types to all types
    if (eventTypes.length > 0 && visibleEventTypeIds.length === 0) {
      setVisibleEventTypeIds(eventTypes.map(type => type.id));
    }
  }, [eventTypes]);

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
    lastEventCountRef.current = allEvents.length;
  };


  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  };

  const getColorWithOpacity = (color: string, opacity: number = 1): string => {
    // Convert hex to rgba if needed
    if (color.startsWith('#')) {
      const hex = color.slice(1);
      const r = parseInt(hex.substring(0, 2), 16);
      const g = parseInt(hex.substring(2, 4), 16);
      const b = parseInt(hex.substring(4, 6), 16);
      return `rgba(${r}, ${g}, ${b}, ${opacity})`;
    }
    // If already rgba or rgb, try to convert
    if (color.startsWith('rgba')) {
      return color.replace(/[\d\.]+\)$/g, `${opacity})`);
    }
    if (color.startsWith('rgb')) {
      return color.replace('rgb', 'rgba').replace(')', `, ${opacity})`);
    }
    return color; // fallback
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

  // Memoize grouped events with filtering applied
  const groupedEvents = useMemo(() => {
    const filteredEvents = events.filter(event => 
      visibleEventTypeIds.includes(event.typeId)
    );
    return groupEventsByDay(filteredEvents);
  }, [events, visibleEventTypeIds]);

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
    setCreateTypeModalVisible(true);
  };

  const handleDeleteEvent = async (eventId: string) => {
    Alert.alert(
      'Delete event',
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

  // Get emoji from event's selected custom value option, or fall back to event type emoji
  const getEventEmoji = (event: Event) => {
    const eventType = eventTypes.find(et => et.id === event.typeId);
    if (!eventType || !event.values) {
      return eventType?.icon || '📝';
    }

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
                return option.emoji;
              }
            } else if (config.customValueConfig.selectionType === 'multi') {
              // Multi select: value is comma-separated option IDs
              const selectedIds = value.toString().split(',').filter(v => v.trim());
              const firstOption = selectedIds
                .map(id => config.customValueConfig?.options?.find(opt => opt.id === id))
                .find(opt => opt?.emoji);
              if (firstOption?.emoji) {
                return firstOption.emoji;
              }
            }
          }
        }
      }
    }

    // Fall back to event type emoji
    return eventType?.icon || '📝';
  };

  const formatDuration = (totalMinutes: number): string => {
    const hours = Math.floor(totalMinutes / 60);
    const minutes = Math.floor(totalMinutes % 60);
    const seconds = Math.round((totalMinutes % 1) * 60);
    
    const parts = [];
    if (hours > 0) parts.push(`${hours}h`);
    if (minutes > 0) parts.push(`${minutes}m`);
    if (seconds > 0) parts.push(`${seconds}s`);
    
    return parts.length > 0 ? parts.join(' ') : '0s';
  };

  const formatVolume = (valueInMl: number, specificUnit?: string): string => {
    if (specificUnit === 'litres') {
      return `${(valueInMl / 1000).toFixed(2)} L`;
    }
    if (specificUnit === 'cup') {
      // Show whole cups, rounded to nearest whole number
      const cups = Math.round(valueInMl / 236.588);
      return `${cups} cup${cups !== 1 ? 's' : ''}`;
    }
    if (specificUnit === 'unit') {
      // Show whole units, rounded to nearest whole number
      const units = Math.round(valueInMl);
      return `${units} unit${units !== 1 ? 's' : ''}`;
    }
    return `${valueInMl} ml`;
  };

  const formatDistance = (valueInCm: number, specificUnit?: string): string => {
    if (specificUnit === 'km') {
      return `${(valueInCm / 100000).toFixed(2)} km`;
    } else if (specificUnit === 'metres') {
      return `${(valueInCm / 100).toFixed(2)} m`;
    } else if (specificUnit === 'inches') {
      return `${(valueInCm / 2.54).toFixed(1)} in`;
    } else if (specificUnit === 'feet') {
      return `${(valueInCm / 30.48).toFixed(2)} ft`;
    } else if (specificUnit === 'miles') {
      return `${(valueInCm / 160934).toFixed(2)} mi`;
    }
    return `${valueInCm} cm`;
  };

  const formatWeight = (valueInKg: number, specificUnit?: string): string => {
    if (specificUnit === 'pounds') {
      return `${(valueInKg * 2.20462).toFixed(1)} lb`;
    }
    return `${valueInKg.toFixed(1)} kg`;
  };

  const formatHeight = (valueInCm: number, specificUnit?: string): string => {
    if (specificUnit === 'imperial') {
      const feet = Math.floor(valueInCm / 30.48);
      const inches = Math.round((valueInCm % 30.48) / 2.54);
      return `${feet}'${inches}"`;
    }
    return `${valueInCm} cm`;
  };

  const formatMeasurements = (valueInCm: number, specificUnit?: string): string => {
    if (!specificUnit) return `${valueInCm} cm`;
    
    let displayValue = valueInCm;
    let unitLabel = 'cm';
    
    if (specificUnit === 'metres') {
      displayValue = valueInCm / 100;
      unitLabel = 'm';
    } else if (specificUnit === 'inches') {
      displayValue = valueInCm / 2.54;
      unitLabel = 'in';
    } else if (specificUnit === 'feet') {
      displayValue = valueInCm / 30.48;
      unitLabel = 'ft';
    } else if (specificUnit === 'cm') {
      unitLabel = 'cm';
    }
    
    // Format with appropriate decimal places
    if (displayValue % 1 === 0) {
      return `${displayValue}${unitLabel}`;
    } else {
      return `${displayValue.toFixed(1)}${unitLabel}`;
    }
  };

  const formatSpeed = (minutes: number, specificUnit?: string): string => {
    // Convert minutes to mm:ss format
    const wholeMinutes = Math.floor(minutes);
    const seconds = Math.round((minutes % 1) * 60);
    const formattedTime = `${wholeMinutes}:${seconds.toString().padStart(2, '0')}`;
    
    // Add unit suffix
    if (specificUnit === 'min_per_mile') {
      return `${formattedTime} /mile`;
    }
    // Default to min_per_km
    return `${formattedTime} /km`;
  };

  const renderEventValues = (event: Event): React.ReactNode[] => {
    const eventType = eventTypes.find(et => et.id === event.typeId);
    if (!eventType) return [];

    const valueElements: React.ReactNode[] = [];

    // Handle multi-value configs (new format)
    if (eventType.valueConfigs && event.values) {
      // Filter to only show values that have showInList enabled (default: first 3)
      const visibleConfigs = eventType.valueConfigs.filter((config, index) => 
        config.showInList !== undefined ? config.showInList : index < 3
      );
      
      visibleConfigs.forEach((config) => {
        const value = event.values?.[config.id];
        if (value === undefined || value === null || value === '') return;

        if (config.valueType === 'rating' && config.ratingSubType) {
          if (config.ratingSubType === 'stars') {
            const rating = parseInt(value.toString());
            valueElements.push(
              <View key={config.id} style={styles.valueItem}>
                <View style={styles.starRatingContainer}>
                  {[1, 2, 3, 4, 5].map(star => {
                    const isFilled = star <= rating;
                    return (
                      <Text 
                        key={star} 
                        style={[
                          styles.star,
                          isFilled ? styles.starFilled : styles.starOutline
                        ]}>
                        {isFilled ? '★' : '☆'}
                      </Text>
                    );
                  })}
                </View>
              </View>
            );
          } else if (config.ratingSubType === 'numbers') {
            valueElements.push(
              <View key={config.id} style={styles.valueItem}>
                <Text variant="body" bold style={styles.eventValue}>
                  {value}/10
                </Text>
              </View>
            );
          } else if (config.ratingSubType === 'levels') {
            const levels = ['Very low', 'Low', 'Medium', 'High', 'Very high'];
            // Levels can be stored as strings (level name) or numbers (1-5)
            let levelText = value.toString();
            // Check if it's a valid level name first
            if (levels.includes(levelText)) {
              // Already a valid level name, use it directly
            } else if (!isNaN(parseFloat(levelText)) && isFinite(parseFloat(levelText))) {
              // It's a number, convert to level name
              const levelIndex = parseInt(levelText) - 1;
              if (levelIndex >= 0 && levelIndex < levels.length) {
                levelText = levels[levelIndex];
              }
            }
            // Always display the level text, even if it doesn't match expected values
            valueElements.push(
              <View key={config.id} style={styles.valueItem}>
                <Text variant="body" bold style={styles.eventValue}>
                  {levelText}
                </Text>
              </View>
            );
          }
        } else if (config.valueType === 'units' && config.unitType) {
          const numValue = parseFloat(value.toString());
          if (numValue > 0) {
            let formattedValue = '';
            if (config.unitType === 'duration') {
              formattedValue = formatDuration(numValue);
            } else if (config.unitType === 'volume') {
              formattedValue = formatVolume(numValue, config.specificUnit);
            } else if (config.unitType === 'distance') {
              formattedValue = formatDistance(numValue, config.specificUnit);
            } else if (config.unitType === 'weight') {
              formattedValue = formatWeight(numValue, config.specificUnit);
            } else if (config.unitType === 'height') {
              formattedValue = formatHeight(numValue, config.specificUnit);
            } else if (config.unitType === 'measurements') {
              formattedValue = formatMeasurements(numValue, config.specificUnit);
            } else if (config.unitType === 'speed') {
              formattedValue = formatSpeed(numValue, config.specificUnit);
            } else {
              formattedValue = `${numValue} ${config.unitType}`;
            }
            valueElements.push(
              <View key={config.id} style={styles.valueItem}>
                <Text variant="body" bold style={styles.eventValue}>
                  {formattedValue}
                </Text>
              </View>
            );
          }
        } else if (config.valueType === 'traffic_lights') {
          valueElements.push(
            <View key={config.id} style={styles.valueItem}>
              <Text variant="body" bold style={styles.eventValue}>
                {value.toString()}
              </Text>
            </View>
          );
        } else if (config.valueType === 'custom' && config.customValueConfig) {
          // Handle custom values
          const displayValue = (() => {
            if (config.customValueConfig.selectionType === 'multi') {
              // Multi-select: value is comma-separated string of option IDs
              const selectedIds = value.toString().split(',').filter(v => v.trim());
              const selectedLabels = selectedIds
                .map(id => config.customValueConfig?.options?.find(opt => opt.id === id)?.label)
                .filter(Boolean);
              return selectedLabels.join(', ');
            } else {
              // Single select: value is option ID
              const option = config.customValueConfig.options?.find(opt => opt.id === value.toString());
              return option?.label || value.toString();
            }
          })();

          if (displayValue) {
            valueElements.push(
              <View key={config.id} style={styles.valueItem}>
                <Text variant="body" bold style={styles.eventValue}>
                  {displayValue}
                </Text>
              </View>
            );
          }
        }
      });
    }

    // Handle legacy single value (for backward compatibility)
    if (event.value && eventType.valueType && eventType.valueType !== 'none') {
      if (eventType.valueType === 'rating') {
        const rating = parseInt(event.value.toString());
        valueElements.push(
          <View key="legacy-rating" style={styles.valueItem}>
            <View style={styles.starRatingContainer}>
              {[1, 2, 3, 4, 5].map(star => {
                const isFilled = star <= rating;
                return (
                  <Text 
                    key={star} 
                    style={[
                      styles.star,
                      isFilled ? styles.starFilled : styles.starOutline
                    ]}>
                    {isFilled ? '★' : '☆'}
                  </Text>
                );
              })}
            </View>
          </View>
        );
      } else if (eventType.valueType === 'units' && event.unitType) {
        const numValue = parseFloat(event.value.toString());
        if (numValue > 0) {
          let formattedValue = '';
          if (event.unitType === 'duration') {
            formattedValue = formatDuration(numValue);
          } else if (event.unitType === 'volume') {
            formattedValue = formatVolume(numValue, event.specificUnit);
          } else if (event.unitType === 'distance') {
            formattedValue = formatDistance(numValue, event.specificUnit);
          } else if (event.unitType === 'weight') {
            formattedValue = formatWeight(numValue, event.specificUnit);
          } else if (event.unitType === 'height') {
            formattedValue = formatHeight(numValue, event.specificUnit);
          } else {
            formattedValue = `${numValue} ${event.unitType}`;
          }
          valueElements.push(
            <View key="legacy-units" style={styles.valueItem}>
              <Text variant="body" bold style={styles.eventValue}>
                {formattedValue}
              </Text>
            </View>
          );
        }
      } else {
        valueElements.push(
          <View key="legacy-other" style={styles.valueItem}>
            <Text variant="body" bold style={styles.eventValue}>
              {event.value.toString()}
            </Text>
          </View>
        );
      }
    }

    return valueElements;
  };

  const handleSettingsPress = () => {
    // Play animation if available (non-blocking, doesn't wait for completion)
    if (cogAnimationRef.current) {
      cogAnimationRef.current.play();
    }
    
    // Call onOpenSettings immediately - don't wait for animation or setTimeout
    // The SectionList rendering was blocking setTimeout callbacks, causing 11+ second delays
    // By calling immediately, React can handle navigation while animation plays in background
    if (onOpenSettings) {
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

  // Get events for a specific date
  const getEventsForDate = (dateString: string): Event[] => {
    const date = new Date(dateString);
    const startOfDay = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
    const endOfDay = startOfDay + 24 * 60 * 60 * 1000 - 1;
    
    return events.filter(event => {
      return event.timestamp >= startOfDay && event.timestamp <= endOfDay;
    }).sort((a, b) => b.timestamp - a.timestamp);
  };

  // Get marked dates for calendar (dates with events)
  const getMarkedDates = () => {
    const marked: {[key: string]: any} = {};
    
    // Filter events by visible event types
    const filteredEvents = events.filter(event => 
      visibleEventTypeIds.includes(event.typeId)
    );
    
    // Group events by date
    const eventsByDate: {[key: string]: Event[]} = {};
    filteredEvents.forEach(event => {
      const date = new Date(event.timestamp);
      const dateString = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
      
      if (!eventsByDate[dateString]) {
        eventsByDate[dateString] = [];
      }
      eventsByDate[dateString].push(event);
    });
    
    // Create marked dates object with all events
    Object.keys(eventsByDate).forEach(dateString => {
      const dayEvents = eventsByDate[dateString];
        const eventCount = dayEvents.length;
        
        marked[dateString] = {
          marked: true,
          dotColor: theme.colors.primary,
          customStyles: {
            container: {
              backgroundColor: 'transparent',
            },
            text: {
              color: theme.colors.text,
            },
          },
        count: eventCount >= 3 ? eventCount : undefined,
        events: dayEvents, // Include ALL events for rendering
      };
    });
    
    return marked;
  };

  // Render events for selected date
  const renderDayEvents = () => {
    if (!selectedDate) return null;
    
    const dayEvents = getEventsForDate(selectedDate).filter(event =>
      visibleEventTypeIds.includes(event.typeId)
    );
    const date = new Date(selectedDate);
    const dayLabel = getDayLabel(date.getTime());
    
    return (
      <View style={styles.dayViewContainer}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => setSelectedDate(null)}>
          <Ionicons name="chevron-back" size={24} color={theme.colors.primary} />
          <Text variant="body" bold color="primary" style={styles.backButtonText}>
            Back to Calendar
          </Text>
        </TouchableOpacity>
        
        <View style={styles.dayHeaderCalendar}>
          <Text variant="heading">{dayLabel}</Text>
        </View>
        
        {dayEvents.length > 0 ? (
          <ScrollView 
            style={styles.dayEventsList}
            contentContainerStyle={styles.dayEventsListContent}>
            {dayEvents.map(item => {
              const isFuture = item.timestamp > Date.now();
              const eventTypeColor = getEventTypeColor(item.typeId);
              
              return (
              <Swipeable
                key={item.id}
                renderRightActions={(progress, dragX) =>
                  renderRightActions(progress, dragX, item)
                }
                overshootRight={false}
                friction={1.5}
                rightThreshold={40}>
                <View
                  style={[
                    styles.eventCardWrapper,
                    {
                      borderLeftColor: isFuture 
                        ? getColorWithOpacity(eventTypeColor, 0.5) // 50% opacity for future events
                        : eventTypeColor,
                    },
                  ]}>
                  <Card
                    padding="md"
                    style={[
                      styles.eventCard,
                      isFuture && styles.futureEventCard,
                    ]}
                    onPress={() => handleEditNote(item)}>
                    <View style={styles.eventRow}>
                      <Text style={styles.emoji}>{getEventEmoji(item)}</Text>
                      <View style={styles.eventContent}>
                        <View style={styles.eventHeader}>
                          <View style={styles.eventHeaderRow}>
                            <Text variant="body" bold>
                              {getEventTypeName(item.typeId)}
                            </Text>
                            {isFuture && (
                              <View style={styles.futureIndicator}>
                                <Ionicons name="time-outline" size={14} color={eventTypeColor} />
                              </View>
                            )}
                          </View>
                        </View>
                        <Text variant="caption" color="textSecondary" style={styles.dateTime}>
                          {formatTime(item.timestamp)}
                        </Text>
                        {renderEventValues(item).length > 0 && (
                          <View style={styles.valuesContainer}>
                            {renderEventValues(item).slice(0, 3).map((element, index, array) => (
                              <React.Fragment key={index}>
                                {element}
                                {index < array.length - 1 && (
                                  <Text variant="body" color="textTertiary" style={styles.valueSeparator}>
                                    {' | '}
                                  </Text>
                                )}
                              </React.Fragment>
                            ))}
                            
                          </View>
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
              );
            })}
          </ScrollView>
        ) : (
          <View style={styles.emptyCardContainer}>
            <Card padding="lg" style={styles.emptyCard}>
              <Text variant="body" color="textSecondary" style={styles.emptyText}>
                No events recorded for this day.
              </Text>
            </Card>
          </View>
        )}
      </View>
    );
  };

  // Memoize marked dates to ensure recalculation when dependencies change
  const markedDates = useMemo(() => {
    return getMarkedDates();
  }, [events, visibleEventTypeIds]);

  // Render calendar view
  const renderCalendarView = () => {
    if (selectedDate) {
      return renderDayEvents();
    }
    
    const handlePrevMonth = () => {
      const prevMonth = new Date(currentCalendarDate);
      prevMonth.setMonth(prevMonth.getMonth() - 1);
      setCurrentCalendarDate(prevMonth);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    };
    
    const handleNextMonth = () => {
      const nextMonth = new Date(currentCalendarDate);
      nextMonth.setMonth(nextMonth.getMonth() + 1);
      setCurrentCalendarDate(nextMonth);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    };

    const handlePrevWeek = () => {
      const prevWeek = new Date(currentCalendarDate);
      prevWeek.setDate(prevWeek.getDate() - 7);
      setCurrentCalendarDate(prevWeek);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    };

    const handleNextWeek = () => {
      const nextWeek = new Date(currentCalendarDate);
      nextWeek.setDate(nextWeek.getDate() + 7);
      setCurrentCalendarDate(nextWeek);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    };
    
    const swipeGesture = Gesture.Pan()
      .onEnd((event) => {
        'worklet';
        const swipeThreshold = 50;
        if (event.translationX > swipeThreshold) {
          // Swipe right - go to previous month
          runOnJS(handlePrevMonth)();
        } else if (event.translationX < -swipeThreshold) {
          // Swipe left - go to next month
          runOnJS(handleNextMonth)();
        }
      });
    
    return (
      <GestureDetector gesture={swipeGesture}>
        <View style={styles.calendarContainer}>
            <CalendarGrid
              currentDate={currentCalendarDate}
              markedDates={markedDates}
              onDayPress={setSelectedDate}
              selectedDate={selectedDate}
              onPrevMonth={handlePrevMonth}
              onNextMonth={handleNextMonth}
              viewMode={calendarViewMode}
              onPrevWeek={handlePrevWeek}
              onNextWeek={handleNextWeek}
              getEventTypeName={getEventTypeName}
              getEventTypeEmoji={getEventTypeEmoji}
              getEventEmoji={getEventEmoji}
              getEventTypeColor={getEventTypeColor}
              formatTime={formatTime}
            onToggleViewMode={() => {
              setCalendarViewMode(calendarViewMode === 'monthly' ? 'weekly' : 'monthly');
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            }}
          />
        
          {Object.keys(markedDates).length === 0 && (
            <Card padding="lg" style={styles.emptyCard}>
              <Text variant="body" color="textSecondary" style={styles.emptyText}>
                No events recorded yet.{'\n'}Tap the + button to record your first event!
              </Text>
            </Card>
          )}
        </View>
      </GestureDetector>
    );
  };

  return (
    <GestureHandlerRootView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Text variant="heading">Events</Text>
          <TouchableOpacity
            onPress={() => {
              setCreateTypeModalVisible(true);
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            }}
            style={styles.addTypeButton}
            activeOpacity={0.7}>
            <PlusIcon size={16} color={theme.colors.text} />
          </TouchableOpacity>
        </View>
        <View style={styles.headerButtons}>
          <TouchableOpacity
            onPress={() => {
              setShowFilterModal(true);
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            }}
            style={styles.filterButton}
            activeOpacity={0.7}>
            <Ionicons 
              name="funnel" 
              size={18} 
              color={theme.colors.text} 
            />
            {(() => {
              // Only count event types that have events (same as filter modal)
              const eventTypeIdsWithEvents = new Set(events.map(event => event.typeId));
              const filterableEventTypes = eventTypes.filter(type => eventTypeIdsWithEvents.has(type.id));
              
              // Only count visible event types that are filterable (have events)
              const visibleFilterableCount = visibleEventTypeIds.filter(id => 
                filterableEventTypes.some(type => type.id === id)
              ).length;
              
              // Show count when filters are active (not all filterable event types are visible)
              const isFiltered = visibleFilterableCount < filterableEventTypes.length;
              if (isFiltered && visibleFilterableCount > 0) {
                return (
                  <View style={styles.filterBadge}>
                    <Text style={styles.filterBadgeText}>{visibleFilterableCount}</Text>
                  </View>
                );
              }
              return null;
            })()}
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleSettingsPress}
            style={styles.settingsButton}
            activeOpacity={0.7}>
            <LottieView
              ref={cogAnimationRef}
              source={require('../../assets/animations/gear-spin.json')}
              loop={false}
              autoPlay={false}
              style={styles.cogAnimation}
              pointerEvents="none"
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* Tabs for List/Calendar view */}
      <View style={styles.tabsContainer}>
        <Tabs
          tabs={[
            {key: 'list', label: 'List'},
            {key: 'calendar', label: 'Calendar'},
          ]}
          activeTab={viewType}
          onTabChange={(key) => {
            setViewType(key as 'list' | 'calendar');
            setSelectedDate(null); // Reset selected date when switching views
          }}
        />
      </View>

      {/* Recorded Events Section */}
      <View style={viewType === 'calendar' ? styles.eventsSectionCalendar : styles.eventsSection}>
        {viewType === 'list' ? (
          <SectionList
            sections={groupedEvents}
            keyExtractor={item => item.id}
            contentContainerStyle={styles.list}
            removeClippedSubviews={true}
            maxToRenderPerBatch={10}
            updateCellsBatchingPeriod={50}
            initialNumToRender={20}
            windowSize={10}
            renderSectionHeader={({section: {title, data}}) => (
              <View style={styles.dayHeader}>
                <View style={styles.dayHeaderContent}>
                  <Text variant="body" bold color="textSecondary">
                    {title}
                  </Text>
                  <Text variant="body" color="textTertiary" style={styles.dayHeaderCount}>
                    {data.length} {data.length === 1 ? 'event' : 'events'}
                  </Text>
                </View>
              </View>
            )}
            renderItem={({item}) => {
              const isFuture = item.timestamp > Date.now();
              const eventTypeColor = getEventTypeColor(item.typeId);
              
              return (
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
                    {
                      borderLeftColor: isFuture 
                        ? getColorWithOpacity(eventTypeColor, 0.5) // 50% opacity for future events
                        : eventTypeColor,
                    },
                  ]}>
                  <Card
                    padding="md"
                    style={[
                      styles.eventCard,
                      isFuture && styles.futureEventCard,
                    ]}
                    onPress={() => handleEditNote(item)}>
                    <View style={styles.eventRow}>
                      <Text style={styles.emoji}>{getEventEmoji(item)}</Text>
                      <View style={styles.eventContent}>
                        <View style={styles.eventHeader}>
                          <View style={styles.eventHeaderRow}>
                            <Text variant="body" bold>
                              {getEventTypeName(item.typeId)}
                            </Text>
                            {isFuture && (
                              <View style={styles.futureIndicator}>
                                <Ionicons name="time-outline" size={14} color={eventTypeColor} />
                              </View>
                            )}
                          </View>
                        </View>
                        <Text variant="caption" color="textSecondary" style={styles.dateTime}>
                          {formatTime(item.timestamp)}
                        </Text>
                        {renderEventValues(item).length > 0 && (
                          <View style={styles.valuesContainer}>
                            {renderEventValues(item).slice(0, 3).map((element, index, array) => (
                              <React.Fragment key={index}>
                                {element}
                                {index < array.length - 1 && (
                                  <Text variant="body" color="textTertiary" style={styles.valueSeparator}>
                                    {' | '}
                                  </Text>
                                )}
                              </React.Fragment>
                            ))}
                           
                          </View>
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
              );
            }}
            ListEmptyComponent={
              <Card padding="lg" style={styles.emptyCard}>
                <Text variant="body" color="textSecondary" style={styles.emptyText}>
                  No events recorded yet.{'\n'}Tap the + button to record your first event!
                </Text>
              </Card>
            }
          />
        ) : (
          renderCalendarView()
        )}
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
          setCreateTypeModalVisible(false);
        }}
        onEventTypeCreated={handleEventTypeCreated}
      />

      {/* Filter Modal */}
      <EventTypeFilterModal
        key={`filter-modal-${events.length}`}
        visible={showFilterModal}
        eventTypes={eventTypes}
        selectedEventTypeIds={visibleEventTypeIds}
        events={events}
        onClose={() => setShowFilterModal(false)}
        onSelectionChange={setVisibleEventTypeIds}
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
    paddingBottom: theme.spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    zIndex: 1000,
    elevation: 10,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  addTypeButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: theme.colors.surfaceElevated,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  filterButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.surfaceElevated,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border,
    position: 'relative',
  },
  filterBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: theme.colors.primary,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
    borderWidth: 2,
    borderColor: theme.colors.surface,
  },
  filterBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: 'bold',
    lineHeight: 12,
  },
  settingsButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.surfaceElevated,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border,
    zIndex: 1001,
    elevation: 11,
  },
  cogAnimation: {
    width: 24,
    height: 24,
  },
  eventsSection: {
    flex: 1,
    paddingHorizontal: theme.spacing.md,
  },
  eventsSectionCalendar: {
    flex: 1,
    minHeight: 0,
    paddingHorizontal: 0,
  },
  sectionTitle: {
    marginBottom: theme.spacing.sm,
  },
  list: {
    paddingTop: 0,
    paddingBottom: 120, // Extra padding for tab bar
  },
  dayHeader: {
    paddingHorizontal: 0,
    paddingVertical: theme.spacing.xs,
    backgroundColor: theme.colors.surface,
    marginBottom: theme.spacing.xs,
  },
  dayHeaderCalendar: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
  },
  dayHeaderContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 0,
  },
  dayHeaderCount: {
    marginLeft: theme.spacing.sm,
  },
  eventCardWrapper: {
    marginBottom: theme.spacing.md,
    borderLeftWidth: 4,
    borderRadius: theme.borderRadius.lg,
    overflow: 'hidden',
  },
  eventCard: {
  },
  futureEventCard: {
    opacity: 0.85,
  },
  eventHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  futureIndicator: {
    marginLeft: theme.spacing.xs,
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
  valuesContainer: {
    marginTop: theme.spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 0,
  },
  valueItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  valueSeparator: {
    marginHorizontal: theme.spacing.xs,
  },
  eventValue: {
    color: theme.colors.primary,
  },
  starRatingContainer: {
    flexDirection: 'row',
    gap: theme.spacing.xs,
    alignItems: 'center',
  },
  star: {
    fontSize: 18,
    lineHeight: 18,
  },
  starFilled: {
    color: theme.colors.primary,
  },
  starOutline: {
    color: '#4B5563',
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
  tabsContainer: {
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.sm,
    paddingBottom: theme.spacing.md,
  },
  calendarContainer: {
    flex: 1,
    minHeight: 0,
  },
  calendarStyle: {
    paddingLeft: 0,
    paddingRight: 0,
    paddingTop: 0,
    paddingBottom: 0,
  },
  calendarDaySquare: {
    flex: 1,
    minHeight: 90,
    justifyContent: 'flex-start',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    paddingTop: theme.spacing.sm,
    paddingBottom: theme.spacing.xs,
    paddingHorizontal: theme.spacing.xs,
    position: 'relative',
  },
  calendarDayToday: {
    backgroundColor: theme.colors.primary + '20',
    borderColor: theme.colors.primary,
    borderWidth: 2,
  },
  calendarDaySelected: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  calendarDayText: {
    fontSize: 14,
    color: theme.colors.text,
    fontWeight: '400',
  },
  calendarDayTextDisabled: {
    color: theme.colors.textTertiary,
  },
  calendarDayTextToday: {
    color: theme.colors.primary,
    fontWeight: '600',
  },
  calendarDayTextSelected: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  typeFilterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.md,
    backgroundColor: theme.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  calendarDayEmoji: {
    position: 'absolute',
    bottom: 4,
    fontSize: 20,
  },
  dayViewContainer: {
    flex: 1,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    gap: theme.spacing.xs,
  },
  backButtonText: {
    marginLeft: theme.spacing.xs,
  },
  dayEventsList: {
    flex: 1,
  },
  dayEventsListContent: {
    paddingHorizontal: theme.spacing.md,
    paddingBottom: 140,
  },
  emptyCardContainer: {
    paddingHorizontal: theme.spacing.md,
  },
  calendarNavigation: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
  },
  navButton: {
    padding: theme.spacing.xs,
  },
  todayButton: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
  },
});

export default EventsScreen;


