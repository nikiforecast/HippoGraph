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
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import {Text, Button, theme} from '../design-system';
import StorageService from '../services/StorageService';
import {Event, EventType} from '../types';

const SCREEN_WIDTH = Dimensions.get('window').width;
const ITEM_WIDTH = 140; // Fixed width for each card
const ITEM_SPACING = 12;

interface EditEventNoteModalProps {
  visible: boolean;
  event: Event;
  onClose: () => void;
  onNoteUpdated: () => void;
}

const EditEventNoteModal: React.FC<EditEventNoteModalProps> = ({
  visible,
  event,
  onClose,
  onNoteUpdated,
}) => {
  const [note, setNote] = useState(event.note || '');
  const [eventTypes, setEventTypes] = useState<EventType[]>([]);
  const [selectedTypeId, setSelectedTypeId] = useState(event.typeId);
  const [selectedDate, setSelectedDate] = useState(new Date(event.timestamp));
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newTypeName, setNewTypeName] = useState('');
  const [newTypeColor, setNewTypeColor] = useState(theme.colors.eventColors[0]);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const insets = useSafeAreaInsets();
  const typeScrollViewRef = useRef<ScrollView>(null);
  const hasInitialized = useRef(false);
  const previousVisible = useRef(visible);
  const nameInputRef = useRef<TextInput>(null);

  useEffect(() => {
    loadEventTypes();
  }, []);

  // Only reset when modal transitions from closed to open
  useEffect(() => {
    if (visible && !previousVisible.current) {
      // Modal just opened - reset everything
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
    
    // Track visible state for next time
    previousVisible.current = visible;
  }, [visible, eventTypes, event.typeId, event.note, event.timestamp]);

  const loadEventTypes = async () => {
    const types = await StorageService.getEventTypes();
    setEventTypes(types);
  };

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

  // Show keyboard with delay after sliding in
  useEffect(() => {
    if (showCreateForm) {
      // Wait for slide animation, then show keyboard
      setTimeout(() => {
        nameInputRef.current?.focus();
      }, 400);
    }
  }, [showCreateForm]);

  const handleCreateEventType = async () => {
    if (!newTypeName.trim()) return;

    try {
      const newType: EventType = {
        id: Date.now().toString(),
        name: newTypeName.trim(),
        color: newTypeColor,
      };
      
      const types = await StorageService.getEventTypes();
      await StorageService.saveEventTypes([...types, newType]);
      
      // Reload types and select the new one
      await loadEventTypes();
      setSelectedTypeId(newType.id);
      
      // Reset form and go back
      setNewTypeName('');
      setNewTypeColor(theme.colors.eventColors[0]);
      setShowCreateForm(false);
    } catch (error) {
      console.error('Error creating event type:', error);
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
    try {
      const events = await StorageService.getEvents();
      const updatedEvents = events.map(e =>
        e.id === event.id
          ? {
              ...e,
              typeId: selectedTypeId,
              timestamp: selectedDate.getTime(),
              note: note.trim() || undefined,
            }
          : e,
      );
      await StorageService.saveEvents(updatedEvents);
      onNoteUpdated();
      onClose();
    } catch (error) {
      console.error('Error updating event:', error);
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
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent>
      <View style={styles.overlay}>
        <TouchableOpacity
          style={styles.backdrop}
          activeOpacity={1}
          onPress={onClose}
        />
        <View
          style={[
            styles.modalContainer,
            keyboardHeight > 0 && {
              bottom: keyboardHeight - (Platform.OS === 'ios' ? insets.bottom : 0),
            },
          ]}>
            <View style={styles.handle} />
            <View style={styles.header}>
              {showCreateForm && (
                <TouchableOpacity
                  onPress={() => setShowCreateForm(false)}
                  style={styles.backButton}>
                  <Text style={styles.backButtonText}>← Back</Text>
                </TouchableOpacity>
              )}
              <Text variant="heading" style={showCreateForm && styles.headingWithBack}>
                {showCreateForm ? 'Create event type' : 'Edit event'}
              </Text>
            </View>

            {!showCreateForm ? (
            <>
            <ScrollView
              style={styles.scrollView}
              contentContainerStyle={styles.scrollContent}
              keyboardShouldPersistTaps="handled">
              {/* Event Type Selector */}
              <View style={styles.section}>
                <Text variant="body" style={styles.label}>
                  Event Type
                </Text>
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
                          <Text style={styles.typeCardText}>{type.name}</Text>
                        </View>
                      </View>
                    ))}
                  </ScrollView>
                  {/* Center indicator */}
                  <View style={styles.centerIndicator} pointerEvents="none" />
                </View>
                
                {/* Add Event Type Button */}
                <TouchableOpacity
                  style={styles.addTypeButton}
                  onPress={() => setShowCreateForm(true)}
                  activeOpacity={0.7}>
                  <Text style={styles.addTypeButtonText}>+ Add event type</Text>
                </TouchableOpacity>
              </View>

              {/* Date and Time Pickers */}
              <View style={styles.section}>
                <Text variant="body" style={styles.label}>
                  Date & Time
                </Text>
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

              {/* Note Input */}
              <View style={styles.section}>
                <Text variant="body" style={styles.label}>
                  Note (Optional)
                </Text>
                <TextInput
                  style={styles.noteInput}
                  value={note}
                  onChangeText={setNote}
                  placeholder="Add a note..."
                  placeholderTextColor={theme.colors.textTertiary}
                  multiline
                  numberOfLines={4}
                />
              </View>
              {/* Date Picker Modal */}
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

            {/* Time Picker Modal */}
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
            </ScrollView>
            </>
            ) : (
              /* Create Event Type Form */
              <>
                <ScrollView
                  style={styles.scrollView}
                  contentContainerStyle={styles.scrollContent}
                  keyboardShouldPersistTaps="handled">
                  <View style={styles.section}>
                    <Text variant="body" style={styles.label}>
                      Event type name
                    </Text>
                    <TextInput
                      ref={nameInputRef}
                      style={styles.input}
                      value={newTypeName}
                      onChangeText={setNewTypeName}
                      placeholder="e.g., Headache, Exercise..."
                      placeholderTextColor={theme.colors.textTertiary}
                    />
                  </View>

                  <View style={styles.section}>
                    <Text variant="body" style={styles.label}>
                      Color
                    </Text>
                    <View style={styles.colorGrid}>
                      {theme.colors.eventColors.map(color => (
                        <TouchableOpacity
                          key={color}
                          style={[
                            styles.colorOption,
                            {backgroundColor: color},
                            newTypeColor === color && styles.colorOptionSelected,
                          ]}
                          onPress={() => setNewTypeColor(color)}
                        />
                      ))}
                    </View>
                  </View>
                </ScrollView>
              </>
            )}
            
            {/* Footer - Always visible at bottom */}
            <View style={[styles.footerContainer, {paddingBottom: Math.max(insets.bottom, 16) + 16}]}>
              <View style={styles.footer}>
                <Button
                  title="Cancel"
                  onPress={() => {
                    if (showCreateForm) {
                      setShowCreateForm(false);
                      setNewTypeName('');
                      setNewTypeColor(theme.colors.eventColors[0]);
                    } else {
                      onClose();
                    }
                  }}
                  variant="ghost"
                  size="medium"
                  style={styles.cancelButton}
                />
                <Button
                  title={showCreateForm ? 'Create' : 'Save'}
                  onPress={showCreateForm ? handleCreateEventType : handleSave}
                  variant="primary"
                  size="medium"
                  style={styles.saveButton}
                  disabled={showCreateForm && !newTypeName.trim()}
                />
              </View>
            </View>
        </View>
      </View>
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
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.md,
    flexShrink: 0,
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
    marginBottom: theme.spacing.lg,
  },
  label: {
    marginBottom: theme.spacing.sm,
    fontWeight: '600',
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
    height: 70,
    borderRadius: theme.borderRadius.lg,
    justifyContent: 'center',
    alignItems: 'center',
    ...theme.shadows.md,
  },
  typeCardText: {
    color: '#FFFFFF',
    fontSize: theme.typography.fontSize.lg,
    fontWeight: '600',
    textAlign: 'center',
    paddingHorizontal: theme.spacing.sm,
  },
  addTypeButton: {
    marginTop: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    alignSelf: 'center',
    borderRadius: theme.borderRadius.md,
    borderWidth: 2,
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.surface,
  },
  addTypeButtonText: {
    color: theme.colors.primary,
    fontSize: theme.typography.fontSize.md,
    fontWeight: '600',
  },
  backButton: {
    marginBottom: theme.spacing.xs,
  },
  backButtonText: {
    color: theme.colors.primary,
    fontSize: theme.typography.fontSize.md,
    fontWeight: '600',
  },
  headingWithBack: {
    marginTop: 0,
  },
  input: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    fontSize: theme.typography.fontSize.md,
    color: theme.colors.text,
    backgroundColor: theme.colors.surface,
  },
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  colorOption: {
    width: 50,
    height: 50,
    borderRadius: theme.borderRadius.md,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  colorOptionSelected: {
    borderColor: theme.colors.text,
    borderWidth: 3,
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
    paddingVertical: theme.spacing.sm,
    fontSize: theme.typography.fontSize.md,
    color: theme.colors.text,
    backgroundColor: theme.colors.surface,
    minHeight: 100,
    textAlignVertical: 'top',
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
  },
  pickerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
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

