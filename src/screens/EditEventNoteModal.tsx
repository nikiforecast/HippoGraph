import React, {useState, useEffect, useRef} from 'react';
import {
  Modal,
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Keyboard,
  Platform,
  Dimensions,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Animated,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import {Text, Button, theme} from '../design-system';
import StorageService from '../services/StorageService';
import {Event, EventType, UnitType} from '../types';
import DurationPicker from '../components/DurationPicker';

const SCREEN_WIDTH = Dimensions.get('window').width;
const ITEM_WIDTH = 140; // Fixed width for each card
const ITEM_SPACING = 12;

interface EditEventNoteModalProps {
  visible: boolean;
  event?: Event; // Optional for record mode
  onClose: () => void;
  onNoteUpdated: () => void;
  onRequestCreateType?: () => void;
  mode?: 'edit' | 'record'; // Mode: edit existing or record new
}

const EditEventNoteModal: React.FC<EditEventNoteModalProps> = ({
  visible,
  event,
  onClose,
  onNoteUpdated,
  onRequestCreateType,
  mode = 'edit',
}) => {
  const isRecordMode = mode === 'record';
  const [note, setNote] = useState(event?.note || '');
  const [eventTypes, setEventTypes] = useState<EventType[]>([]);
  const [selectedTypeId, setSelectedTypeId] = useState(event?.typeId || '');
  const [selectedDate, setSelectedDate] = useState(
    event ? new Date(event.timestamp) : new Date()
  );
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [eventValue, setEventValue] = useState<string>(event?.value?.toString() || '');
  const [selectedUnitType, setSelectedUnitType] = useState<UnitType>(event?.unitType || 'volume');
  const [hours, setHours] = useState<string>('');
  const [minutes, setMinutes] = useState<string>('');
  const [seconds, setSeconds] = useState<string>('');
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const insets = useSafeAreaInsets();
  const typeScrollViewRef = useRef<ScrollView>(null);
  const hasInitialized = useRef(false);
  const previousVisible = useRef(visible);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(300)).current;
  const [isClosing, setIsClosing] = useState(false);

  useEffect(() => {
    loadEventTypes();
  }, []);

  // Animation for modal opening
  useEffect(() => {
    if (visible && !isClosing) {
      setIsClosing(false);
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.spring(slideAnim, {
          toValue: 0,
          useNativeDriver: true,
          speed: 14,
          bounciness: 4,
        }),
      ]).start();
    }
  }, [visible, fadeAnim, slideAnim, isClosing]);

  const handleClose = () => {
    setIsClosing(true);
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 150,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 300,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setIsClosing(false);
      onClose();
    });
  };

  // Only reset when modal transitions from closed to open
  useEffect(() => {
    if (visible && !previousVisible.current) {
      // Modal just opened - reload event types and reset everything
      loadEventTypes();
      
      if (isRecordMode) {
        // Record mode: defaults
        setNote('');
        setSelectedDate(new Date());
        hasInitialized.current = false;
        
        // Select first event type
        if (eventTypes.length > 0) {
          setSelectedTypeId(eventTypes[0].id);
        }
      } else if (event) {
        // Edit mode: load from event
        setNote(event.note || '');
        setSelectedDate(new Date(event.timestamp));
        hasInitialized.current = false;
        
        // Set selected type to the event's type, or first type if not found
        if (eventTypes.length > 0) {
          const typeExists = eventTypes.some(t => t.id === event.typeId);
          if (typeExists) {
            setSelectedTypeId(event.typeId);
          } else {
            setSelectedTypeId(eventTypes[0].id);
          }
        }
      }
    }
    
    // Track visible state for next time
    previousVisible.current = visible;
  }, [visible, eventTypes, event?.typeId, event?.note, event?.timestamp, isRecordMode]);

  const loadEventTypes = async () => {
    const types = await StorageService.getEventTypes();
    setEventTypes(types);
    
    // In record mode, auto-select first type if none selected
    if (isRecordMode && !selectedTypeId && types.length > 0) {
      setSelectedTypeId(types[0].id);
    }
  };

  // Reset value when event type changes
  useEffect(() => {
    if (selectedTypeId && eventTypes.length > 0) {
      const selectedType = eventTypes.find(t => t.id === selectedTypeId);
      
      // If changing to a different event type in record mode, reset value
      if (isRecordMode && !event) {
        setEventValue('');
        setHours('');
        setMinutes('');
        setSeconds('');
        if (selectedType?.valueType === 'units' && selectedType.unitType) {
          setSelectedUnitType(selectedType.unitType);
        }
      }
      // If editing an existing event, keep the value
      else if (event && event.typeId === selectedTypeId) {
        // Special handling for duration - parse into hours/minutes/seconds
        if (event.unitType === 'duration' && event.value) {
          const totalMinutes = parseFloat(event.value.toString());
          const h = Math.floor(totalMinutes / 60);
          const m = Math.floor(totalMinutes % 60);
          const s = Math.round((totalMinutes % 1) * 60);
          
          setHours(h > 0 ? h.toString() : '');
          setMinutes(m > 0 ? m.toString() : '');
          setSeconds(s > 0 ? s.toString() : '');
          setEventValue('');
        } else {
        setEventValue(event.value?.toString() || '');
          setHours('');
          setMinutes('');
          setSeconds('');
        }
        
        if (event.unitType) {
          setSelectedUnitType(event.unitType);
        }
      }
    }
  }, [selectedTypeId, eventTypes]);

  // Scroll to selected item when modal opens and event types are loaded
  useEffect(() => {
    if (visible && eventTypes.length > 0 && !hasInitialized.current && selectedTypeId) {
      const selectedIndex = eventTypes.findIndex(t => t.id === selectedTypeId);
      
      if (selectedIndex !== -1) {
        // Delay to ensure ScrollView is fully mounted
        setTimeout(() => {
          if (typeScrollViewRef.current && !hasInitialized.current) {
            const targetX = selectedIndex * (ITEM_WIDTH + ITEM_SPACING);
            typeScrollViewRef.current.scrollTo({
              x: targetX,
              animated: false,
            });
            hasInitialized.current = true;
          }
        }, 250);
      } else {
        // If not found, just initialize at position 0
        hasInitialized.current = true;
      }
    }
  }, [visible, eventTypes, selectedTypeId]);

  const handleTypeScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    // Only update selection if already initialized
    if (!hasInitialized.current) return;
    
    const scrollX = event.nativeEvent.contentOffset.x;
    // Account for the initial margin and calculate index
    const index = Math.round(scrollX / (ITEM_WIDTH + ITEM_SPACING));
    
    if (index >= 0 && index < eventTypes.length) {
      const newSelectedId = eventTypes[index].id;
      if (newSelectedId !== selectedTypeId) {
        setSelectedTypeId(newSelectedId);
        // Trigger light haptic feedback when selection changes
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    }
  };

  const handleTypeScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    // Only snap if already initialized
    if (!hasInitialized.current) return;
    
    const scrollX = event.nativeEvent.contentOffset.x;
    // Account for the initial margin and calculate index
    const index = Math.round(scrollX / (ITEM_WIDTH + ITEM_SPACING));
    
    if (typeScrollViewRef.current && index >= 0 && index < eventTypes.length) {
      // Snap to the centered position
      const targetX = index * (ITEM_WIDTH + ITEM_SPACING);
      typeScrollViewRef.current.scrollTo({
        x: targetX,
        animated: true,
      });
      setSelectedTypeId(eventTypes[index].id);
    }
  };


  useEffect(() => {
    if (Platform.OS === 'ios') {
      const showSubscription = Keyboard.addListener('keyboardWillShow', e => {
        setKeyboardHeight(e.endCoordinates.height);
      });
      const hideSubscription = Keyboard.addListener('keyboardWillHide', () => {
        setKeyboardHeight(0);
      });

      return () => {
        showSubscription.remove();
        hideSubscription.remove();
      };
    } else {
      const showSubscription = Keyboard.addListener('keyboardDidShow', e => {
        setKeyboardHeight(e.endCoordinates.height);
      });
      const hideSubscription = Keyboard.addListener('keyboardDidHide', () => {
        setKeyboardHeight(0);
      });

      return () => {
        showSubscription.remove();
        hideSubscription.remove();
      };
    }
  }, []);

  const handleSave = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      const timestamp = selectedDate.getTime();
      const selectedType = eventTypes.find(t => t.id === selectedTypeId);
      
      // Prepare value and unitType based on event type's valueType
      let value: string | number | undefined;
      let unitType: UnitType | undefined;
      
      if (selectedType?.valueType && selectedType.valueType !== 'none') {
        if (selectedType.valueType === 'units') {
          // Use the event type's configured unit type if available, otherwise use selected
          unitType = selectedType.unitType || selectedUnitType;
          
          // Special handling for duration
          if (unitType === 'duration') {
            const h = parseInt(hours) || 0;
            const m = parseInt(minutes) || 0;
            const s = parseInt(seconds) || 0;
            const totalMinutes = h * 60 + m + s / 60;
            value = totalMinutes > 0 ? totalMinutes : undefined;
          } else {
          value = eventValue ? parseFloat(eventValue) : undefined;
          }
        } else {
          value = eventValue || undefined;
        }
      }
      
      if (isRecordMode) {
        // Record mode: create new event
        const newEvent: Event = {
          id: Date.now().toString(),
          typeId: selectedTypeId,
          timestamp,
          note: note.trim() || undefined,
          value,
          unitType,
        };
        await StorageService.addEvent(newEvent);
      } else if (event) {
        // Edit mode: update existing event
        const events = await StorageService.getEvents();
        const updatedEvents = events.map(e =>
          e.id === event.id
            ? {
                ...e,
                typeId: selectedTypeId,
                timestamp,
                note: note.trim() || undefined,
                value,
                unitType,
              }
            : e,
        );
        await StorageService.saveEvents(updatedEvents);
      }
      
      onNoteUpdated();
      handleClose();
    } catch (error) {
      console.error('Error saving event:', error);
    }
  };

  const handleDateChange = (event: any, date?: Date) => {
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
      if (date && event.type === 'set') {
        const newDate = new Date(selectedDate);
        newDate.setFullYear(date.getFullYear(), date.getMonth(), date.getDate());
        setSelectedDate(newDate);
      }
    } else if (date) {
      // iOS - update in real-time as user scrolls
      const newDate = new Date(selectedDate);
      newDate.setFullYear(date.getFullYear(), date.getMonth(), date.getDate());
      setSelectedDate(newDate);
    }
  };

  const handleTimeChange = (event: any, date?: Date) => {
    if (Platform.OS === 'android') {
      setShowTimePicker(false);
      if (date && event.type === 'set') {
        const newDate = new Date(selectedDate);
        newDate.setHours(date.getHours(), date.getMinutes());
        setSelectedDate(newDate);
      }
    } else if (date) {
      // iOS - update in real-time as user scrolls
      const newDate = new Date(selectedDate);
      newDate.setHours(date.getHours(), date.getMinutes());
      setSelectedDate(newDate);
    }
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  };

  const selectedEventType = eventTypes.find(t => t.id === selectedTypeId);

  return (
    <>
    <Modal
      visible={visible || isClosing}
      transparent
      animationType="none"
      onRequestClose={handleClose}
      statusBarTranslucent>
      <Animated.View style={[styles.overlay, {opacity: fadeAnim}]}>
        <TouchableOpacity
          style={styles.backdrop}
          activeOpacity={1}
          onPress={handleClose}
        />
        <Animated.View
          style={[
            styles.modalContainer,
            {transform: [{translateY: slideAnim}]},
            keyboardHeight > 0 && {
              bottom: keyboardHeight - (Platform.OS === 'ios' ? insets.bottom : 0),
            },
          ]}>
            <View style={styles.handle} />
            <View style={styles.header}>
              <Text variant="heading">{isRecordMode ? 'Record event' : 'Edit event'}</Text>
              <TouchableOpacity
                onPress={() => {
                  console.log('+ Add button pressed, onRequestCreateType:', onRequestCreateType);
                  if (onRequestCreateType) {
                    onRequestCreateType();
                  } else {
                    console.log('onRequestCreateType is undefined!');
                  }
                }}
                style={styles.addButton}>
                <Text style={styles.addButtonText}>+ Add event type</Text>
              </TouchableOpacity>
            </View>
            <ScrollView
              style={styles.scrollView}
              contentContainerStyle={styles.scrollContent}
              keyboardShouldPersistTaps="handled">
              {/* Date and Time Pickers */}
              <View style={styles.section}>
                
                <TouchableOpacity
                  style={styles.dateTimeButtonFull}
                  onPress={() => setShowDatePicker(true)}>
                  <Text style={styles.dateTimeLabel}>Date</Text>
                  <Text style={styles.dateTimeText}>{formatDate(selectedDate)}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.dateTimeButtonFull}
                  onPress={() => setShowTimePicker(true)}>
                  <Text style={styles.dateTimeLabel}>Time</Text>
                  <Text style={styles.dateTimeText}>{formatTime(selectedDate)}</Text>
                </TouchableOpacity>
              </View>

              {/* Event Type Selector */}
              <View style={styles.section}>
               
                <View style={styles.carouselContainer}>
                  <ScrollView
                    ref={typeScrollViewRef}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    snapToInterval={ITEM_WIDTH + ITEM_SPACING}
                    decelerationRate="fast"
                    contentContainerStyle={styles.typeScrollContent}
                    onScroll={handleTypeScroll}
                    onMomentumScrollEnd={handleTypeScrollEnd}
                    scrollEventThrottle={16}
                    style={styles.typeScrollView}>
                    {eventTypes.map((type, index) => (
                      <View
                        key={type.id}
                        style={[
                          styles.typeCarouselItem,
                          index === 0 && {marginLeft: (SCREEN_WIDTH - ITEM_WIDTH) / 2},
                          index === eventTypes.length - 1 && {
                            marginRight: (SCREEN_WIDTH - ITEM_WIDTH) / 2,
                          },
                        ]}>
                        <View
                          style={[
                            styles.typeCard,
                            {
                              backgroundColor: type.color,
                              opacity: selectedTypeId === type.id ? 1 : 0.5,
                              transform: [
                                {scale: selectedTypeId === type.id ? 1 : 0.85},
                              ],
                            },
                          ]}>
                          {type.icon && (
                            <Text style={styles.typeCardEmoji}>{type.icon}</Text>
                          )}
                          <Text 
                            style={styles.typeCardText}
                            numberOfLines={1}
                            ellipsizeMode="tail">
                            {type.name}
                          </Text>
                        </View>
                      </View>
                    ))}
                  </ScrollView>
                  {/* Center indicator */}
                  <View style={styles.centerIndicator} pointerEvents="none" />
                </View>
              </View>

              {/* Value Input */}
              {eventTypes.find(t => t.id === selectedTypeId)?.valueType && 
               eventTypes.find(t => t.id === selectedTypeId)?.valueType !== 'none' && (
                <View style={styles.section}>
                  {(() => {
                    const selectedType = eventTypes.find(t => t.id === selectedTypeId);
                    const valueType = selectedType?.valueType;
                    
                    if (valueType === 'units') {
                      // If the event type has a configured unit type, use it and don't show selector
                      const configuredUnitType = selectedType?.unitType;
                      
                      if (configuredUnitType) {
                        // Special handling for duration
                        if (configuredUnitType === 'duration') {
                          return (
                            <>
                              <Text variant="label" style={styles.unitTypeLabel}>
                                Duration
                              </Text>
                              <DurationPicker
                                hours={hours}
                                minutes={minutes}
                                seconds={seconds}
                                onHoursChange={setHours}
                                onMinutesChange={setMinutes}
                                onSecondsChange={setSeconds}
                              />
                            </>
                          );
                        }
                        
                        // Other unit types - just show the value input
                        const unitLabel = configuredUnitType.charAt(0).toUpperCase() + configuredUnitType.slice(1);
                        
                        return (
                          <>
                            <Text variant="label" style={styles.unitTypeLabel}>
                              {unitLabel}
                            </Text>
                            <TextInput
                              style={styles.valueInput}
                              value={eventValue}
                              onChangeText={setEventValue}
                              placeholder={`Enter ${unitLabel.toLowerCase()}...`}
                              placeholderTextColor={theme.colors.textTertiary}
                              keyboardType="numeric"
                            />
                          </>
                        );
                      } else {
                        // Legacy: Show unit type selector for event types without configured unit type
                      const unitTypes: {value: UnitType, label: string}[] = [
                        {value: 'volume', label: 'Volume'},
                          {value: 'duration', label: 'Duration'},
                        {value: 'distance', label: 'Distance'},
                        {value: 'weight', label: 'Weight'},
                        {value: 'height', label: 'Height'},
                      ];
                      
                      return (
                        <>
                          <View style={styles.unitTypeSelector}>
                            {unitTypes.map(ut => (
                              <TouchableOpacity
                                key={ut.value}
                                style={[
                                  styles.unitTypePill,
                                  selectedUnitType === ut.value && styles.unitTypePillSelected,
                                ]}
                                onPress={() => setSelectedUnitType(ut.value)}>
                                <Text 
                                  style={[
                                    styles.unitTypePillText,
                                    selectedUnitType === ut.value && styles.unitTypePillTextSelected,
                                  ]}>
                                  {ut.label}
                                </Text>
                              </TouchableOpacity>
                            ))}
                          </View>
                          <TextInput
                            style={styles.valueInput}
                            value={eventValue}
                            onChangeText={setEventValue}
                            placeholder="Enter value..."
                            placeholderTextColor={theme.colors.textTertiary}
                            keyboardType="numeric"
                          />
                        </>
                      );
                      }
                    }
                    
                    if (valueType === 'rating') {
                      const ratings = ['Very low', 'Low', 'Medium', 'High', 'Very high'];
                      return (
                        <View style={styles.ratingSelector}>
                          {ratings.map(rating => (
                            <TouchableOpacity
                              key={rating}
                              style={[
                                styles.ratingOption,
                                eventValue === rating && styles.ratingOptionSelected,
                              ]}
                              onPress={() => setEventValue(rating)}>
                              <Text 
                                style={[
                                  styles.ratingOptionText,
                                  eventValue === rating && styles.ratingOptionTextSelected,
                                ]}>
                                {rating}
                              </Text>
                            </TouchableOpacity>
                          ))}
                        </View>
                      );
                    }
                    
                    if (valueType === 'size') {
                      const sizes = ['X Small', 'Small', 'Medium', 'Large', 'X Large'];
                      return (
                        <View style={styles.sizeSelector}>
                          {sizes.map(size => (
                            <TouchableOpacity
                              key={size}
                              style={[
                                styles.sizeOption,
                                eventValue === size && styles.sizeOptionSelected,
                              ]}
                              onPress={() => setEventValue(size)}>
                              <Text 
                                style={[
                                  styles.sizeOptionText,
                                  eventValue === size && styles.sizeOptionTextSelected,
                                ]}>
                                {size}
                              </Text>
                            </TouchableOpacity>
                          ))}
                        </View>
                      );
                    }
                    
                    if (valueType === 'traffic_lights') {
                      const trafficLights = [
                        {value: 'Red', color: '#EF4444'},
                        {value: 'Amber', color: '#F59E0B'},
                        {value: 'Green', color: '#10B981'},
                      ];
                      return (
                        <View style={styles.ragSelector}>
                          {trafficLights.map(light => (
                            <TouchableOpacity
                              key={light.value}
                              style={[
                                styles.ragOption,
                                {borderColor: light.color},
                                eventValue === light.value && {backgroundColor: light.color},
                              ]}
                              onPress={() => setEventValue(light.value)}>
                              <Text 
                                style={[
                                  styles.ragOptionText,
                                  eventValue === light.value && styles.ragOptionTextSelected,
                                ]}>
                                {light.value}
                              </Text>
                            </TouchableOpacity>
                          ))}
                        </View>
                      );
                    }
                    
                    return null;
                  })()}
                </View>
              )}

              {/* Note Input */}
              <View style={styles.section}>
                
                <TextInput
                  style={styles.noteInput}
                  value={note}
                  onChangeText={setNote}
                  placeholder="Optional note..."
                  placeholderTextColor={theme.colors.textTertiary}
                  multiline
                  numberOfLines={4}
                />
              </View>
            </ScrollView>
            
            {/* Footer - Always visible at bottom */}
            <View style={[styles.footerContainer, {paddingBottom: Math.max(insets.bottom, 16) + 16}]}>
              <View style={styles.footer}>
                <Button
                  title="Cancel"
                  onPress={handleClose}
                  variant="ghost"
                  size="medium"
                  style={styles.cancelButton}
                />
                <Button
                  title={isRecordMode ? 'Record' : 'Save'}
                  onPress={handleSave}
                  variant="primary"
                  size="medium"
                  style={styles.saveButton}
                  disabled={!selectedTypeId}
                />
              </View>
            </View>
        </Animated.View>
      </Animated.View>

      {/* Date Picker Modal - Outside main modal for proper z-index */}
            {showDatePicker && Platform.OS === 'ios' && (
              <View style={styles.pickerModalOverlay}>
                <TouchableOpacity
                  style={styles.pickerBackdrop}
                  activeOpacity={1}
                  onPress={() => setShowDatePicker(false)}
                />
                <View style={styles.pickerContainer}>
                  <View style={styles.pickerHeader}>
                    <TouchableOpacity onPress={() => setShowDatePicker(false)}>
                      <Text style={styles.pickerButton}>Done</Text>
                    </TouchableOpacity>
                  </View>
                  <DateTimePicker
                    value={selectedDate}
                    mode="date"
                    display="spinner"
                    onChange={handleDateChange}
                    themeVariant="dark"
                    textColor={theme.colors.text}
                    style={styles.picker}
                  />
                </View>
              </View>
            )}
            {showDatePicker && Platform.OS !== 'ios' && (
              <DateTimePicker
                value={selectedDate}
                mode="date"
                display="default"
                onChange={handleDateChange}
                themeVariant="dark"
              />
            )}

      {/* Time Picker Modal - Outside main modal for proper z-index */}
            {showTimePicker && Platform.OS === 'ios' && (
              <View style={styles.pickerModalOverlay}>
                <TouchableOpacity
                  style={styles.pickerBackdrop}
                  activeOpacity={1}
                  onPress={() => setShowTimePicker(false)}
                />
                <View style={styles.pickerContainer}>
                  <View style={styles.pickerHeader}>
                    <TouchableOpacity onPress={() => setShowTimePicker(false)}>
                      <Text style={styles.pickerButton}>Done</Text>
                    </TouchableOpacity>
                  </View>
                  <DateTimePicker
                    value={selectedDate}
                    mode="time"
                    display="spinner"
                    onChange={handleTimeChange}
                    themeVariant="dark"
                    textColor={theme.colors.text}
                    style={styles.picker}
                  />
                </View>
              </View>
            )}
            {showTimePicker && Platform.OS !== 'ios' && (
              <DateTimePicker
                value={selectedDate}
                mode="time"
                display="default"
                onChange={handleTimeChange}
                themeVariant="dark"
              />
            )}
    </Modal>
  </>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  backdrop: {
    flex: 1,
  },
  modalContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: theme.colors.surfaceElevated,
    borderTopLeftRadius: theme.borderRadius.xl,
    borderTopRightRadius: theme.borderRadius.xl,
    maxHeight: '85%',
    ...theme.shadows.lg,
    display: 'flex',
    flexDirection: 'column',
  },
  modalContent: {
    flex: 1,
    flexDirection: 'column',
    minHeight: 0,
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: theme.colors.border,
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: theme.spacing.sm,
    marginBottom: theme.spacing.md,
    flexShrink: 0,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.md,
    flexShrink: 0,
  },
  addButton: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
  },
  addButtonText: {
    color: theme.colors.primary,
    fontSize: theme.typography.fontSize.md,
    fontWeight: '600',
  },
  scrollView: {
    flex: 1,
    minHeight: 0,
  },
  scrollContent: {
    padding: theme.spacing.lg,
    paddingBottom: theme.spacing.xxl,
  },
  section: {
    marginBottom: theme.spacing.md,
  },
  carouselContainer: {
    position: 'relative',
    marginHorizontal: -theme.spacing.lg,
  },
  typeScrollView: {
    flexGrow: 0,
  },
  typeScrollContent: {
    paddingVertical: theme.spacing.sm,
  },
  typeCarouselItem: {
    width: ITEM_WIDTH,
    marginRight: ITEM_SPACING,
  },
  typeCard: {
    minHeight: 70,
    borderRadius: theme.borderRadius.lg,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: theme.spacing.sm,
    ...theme.shadows.md,
  },
  typeCardEmoji: {
    fontSize: 28,
    marginBottom: theme.spacing.xs,
    lineHeight: 32,
  },
  typeCardText: {
    color: '#FFFFFF',
    fontSize: theme.typography.fontSize.md,
    fontWeight: '600',
    textAlign: 'center',
    paddingHorizontal: theme.spacing.sm,
  },
  centerIndicator: {
    position: 'absolute',
    left: (SCREEN_WIDTH - ITEM_WIDTH) / 2 - 8,
    top: 0,
    bottom: 0,
    width: ITEM_WIDTH + 16,
    borderWidth: 2,
    borderColor: theme.colors.primary,
    borderRadius: theme.borderRadius.lg + 2,
    opacity: 0.3,
  },
  dateTimeButtonFull: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    marginBottom: theme.spacing.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 52,
  },
  dateTimeLabel: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.fontSize.md,
    fontWeight: '600',
  },
  dateTimeText: {
    color: theme.colors.text,
    fontSize: theme.typography.fontSize.md,
  },
  noteInput: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    fontSize: theme.typography.fontSize.md,
    color: theme.colors.text,
    backgroundColor: theme.colors.surface,
    minHeight: 100,
    textAlignVertical: 'top',
  },
  valueInput: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    fontSize: theme.typography.fontSize.md,
    color: theme.colors.text,
    backgroundColor: theme.colors.surface,
    minHeight: 52,
  },
  unitTypeSelector: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.xs,
    marginBottom: theme.spacing.sm,
  },
  unitTypeLabel: {
    marginBottom: theme.spacing.sm,
  },
  unitTypePill: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.borderRadius.full,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  unitTypePillSelected: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  unitTypePillText: {
    fontSize: theme.typography.fontSize.sm,
    color: theme.colors.text,
  },
  unitTypePillTextSelected: {
    color: '#FFFFFF',
    fontWeight: theme.typography.fontWeight.semibold,
  },
  ratingSelector: {
    gap: theme.spacing.sm,
  },
  ratingOption: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  ratingOptionSelected: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  ratingOptionText: {
    fontSize: theme.typography.fontSize.md,
    color: theme.colors.text,
    textAlign: 'center',
  },
  ratingOptionTextSelected: {
    color: '#FFFFFF',
    fontWeight: theme.typography.fontWeight.semibold,
  },
  sizeSelector: {
    gap: theme.spacing.sm,
  },
  sizeOption: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  sizeOptionSelected: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  sizeOptionText: {
    fontSize: theme.typography.fontSize.md,
    color: theme.colors.text,
    textAlign: 'center',
  },
  sizeOptionTextSelected: {
    color: '#FFFFFF',
    fontWeight: theme.typography.fontWeight.semibold,
  },
  ragSelector: {
    flexDirection: 'row',
    gap: theme.spacing.md,
    justifyContent: 'space-around',
  },
  ragOption: {
    flex: 1,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.lg,
    borderRadius: theme.borderRadius.md,
    borderWidth: 2,
    backgroundColor: theme.colors.surface,
    alignItems: 'center',
  },
  ragOptionText: {
    fontSize: theme.typography.fontSize.md,
    color: theme.colors.text,
    fontWeight: theme.typography.fontWeight.semibold,
  },
  ragOptionTextSelected: {
    color: '#FFFFFF',
  },
  footerContainer: {
    flexShrink: 0,
    backgroundColor: theme.colors.surfaceElevated,
  },
  footer: {
    flexDirection: 'row',
    gap: theme.spacing.md,
    padding: theme.spacing.lg,
    paddingTop: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  cancelButton: {
    flex: 1,
  },
  saveButton: {
    flex: 1,
  },
  pickerModalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'flex-end',
    zIndex: 1000,
    elevation: 1000, // For Android
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  pickerBackdrop: {
    flex: 1,
  },
  pickerContainer: {
    backgroundColor: theme.colors.surfaceElevated,
    borderTopLeftRadius: theme.borderRadius.xl,
    borderTopRightRadius: theme.borderRadius.xl,
    paddingBottom: theme.spacing.xl,
    alignItems: 'center',
  },
  pickerHeader: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.md,
    paddingBottom: theme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    width: '100%',
  },
  pickerButton: {
    color: theme.colors.primary,
    fontSize: theme.typography.fontSize.md,
    fontWeight: '600',
  },
  picker: {
    height: 200,
    width: '100%',
  },
});

export default EditEventNoteModal;

