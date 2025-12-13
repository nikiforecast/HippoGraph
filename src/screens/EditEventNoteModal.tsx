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
import {SafeAreaView, useSafeAreaInsets} from 'react-native-safe-area-context';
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
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const insets = useSafeAreaInsets();
  const typeScrollViewRef = useRef<ScrollView>(null);
  const hasInitialized = useRef(false);
  const previousVisible = useRef(visible);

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
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}>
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
          <SafeAreaView edges={['bottom']} style={styles.modalContent}>
            <View style={styles.handle} />
            <View style={styles.header}>
              <Text variant="heading">Edit event</Text>
            </View>

            <ScrollView
              style={styles.scrollView}
              contentContainerStyle={styles.scrollContent}
              keyboardShouldPersistTaps="handled">
              {/* Event Type Selector */}
              <View style={styles.section}>
                <Text variant="body" style={styles.label}>
                  Event Type (scroll to select)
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
            </ScrollView>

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

            <View style={styles.footer}>
              <Button
                title="Cancel"
                onPress={onClose}
                variant="ghost"
                size="medium"
                style={styles.cancelButton}
              />
              <Button
                title="Save"
                onPress={handleSave}
                variant="primary"
                size="medium"
                style={styles.saveButton}
              />
            </View>
          </SafeAreaView>
        </View>
      </View>
    </Modal>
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
    maxHeight: '80%',
    ...theme.shadows.lg,
  },
  modalContent: {
    flex: 1,
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: theme.colors.border,
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: theme.spacing.sm,
    marginBottom: theme.spacing.md,
  },
  header: {
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.md,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: theme.spacing.lg,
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
  centerIndicator: {
    position: 'absolute',
    left: (SCREEN_WIDTH - ITEM_WIDTH) / 2 - 2,
    top: 0,
    bottom: 0,
    width: ITEM_WIDTH + 4,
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

