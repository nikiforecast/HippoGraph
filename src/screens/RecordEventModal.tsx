import React, {useState, useEffect, useRef} from 'react';
import {
  Modal,
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Text, Button, theme} from '../design-system';
import StorageService from '../services/StorageService';
import {EventType, VolumeUnit} from '../types';
import DurationPicker from '../components/DurationPicker';
import VolumePicker from '../components/VolumePicker';
import * as Haptics from 'expo-haptics';

interface RecordEventModalProps {
  visible: boolean;
  onClose: () => void;
  onEventRecorded?: () => void;
}

const RecordEventModal: React.FC<RecordEventModalProps> = ({
  visible,
  onClose,
  onEventRecorded,
}) => {
  const [eventTypes, setEventTypes] = useState<EventType[]>([]);
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [value, setValue] = useState<string>('');
  const [hours, setHours] = useState<string>('');
  const [minutes, setMinutes] = useState<string>('');
  const [seconds, setSeconds] = useState<string>('');
  const [volumeValue, setVolumeValue] = useState<string>('');
  const [volumeUnit, setVolumeUnit] = useState<VolumeUnit>('ml');
  const insets = useSafeAreaInsets();
  const scrollViewRef = useRef<ScrollView>(null);
  const footerRef = useRef<View>(null);

  useEffect(() => {
    loadEventTypes();
  }, []);

  useEffect(() => {
    if (visible) {
      // Reload event types when modal opens (to reflect any changes from settings)
      loadEventTypes();
    } else {
      // Reset form when modal closes
      setSelectedType(null);
      setValue('');
      setHours('');
      setMinutes('');
      setSeconds('');
      setVolumeValue('');
      setVolumeUnit('ml');
    }
  }, [visible]);

  const loadEventTypes = async () => {
    const allTypes = await StorageService.getEventTypes();
    const enabled = await StorageService.getEnabledEventTypes();
    
    // Filter to only show enabled types
    if (enabled !== null) {
      // We have saved preferences, use them (even if empty array)
      const enabledSet = new Set(enabled);
      const filteredTypes = allTypes.filter(t => enabledSet.has(t.id));
      setEventTypes(filteredTypes);
    } else {
      // No saved preferences yet, show all (default behavior)
      setEventTypes(allTypes);
    }
  };

  const handleRecord = async () => {
    if (selectedType) {
      try {
        const eventType = eventTypes.find(t => t.id === selectedType);
        const newEvent: any = {
          id: Date.now().toString(),
          typeId: selectedType,
          timestamp: Date.now(),
        };
        
        // Add value if the event type requires it
        if (eventType?.valueType && eventType.valueType !== 'none') {
          // Special handling for duration
          if (eventType.unitType === 'duration') {
            const h = parseInt(hours) || 0;
            const m = parseInt(minutes) || 0;
            const s = parseInt(seconds) || 0;
            const totalMinutes = h * 60 + m + s / 60;
            
            if (totalMinutes > 0) {
              newEvent.value = totalMinutes.toString();
              newEvent.unitType = eventType.unitType;
            }
          } else if (eventType.unitType === 'volume') {
            // Special handling for volume - convert to ml
            const numValue = parseFloat(volumeValue) || 0;
            if (numValue > 0) {
              const valueInMl = volumeUnit === 'litres' ? numValue * 1000 : numValue;
              newEvent.value = valueInMl.toString();
              newEvent.unitType = eventType.unitType;
              newEvent.specificUnit = volumeUnit;
            }
          } else if (value) {
            // Rating is stored as a number (1-5)
            if (eventType.valueType === 'rating') {
              newEvent.value = parseInt(value) || undefined;
            } else {
              newEvent.value = value;
            }
            if (eventType.unitType) {
              newEvent.unitType = eventType.unitType;
            }
          }
        }
        
        await StorageService.addEvent(newEvent);
        onEventRecorded?.();
        onClose();
      } catch (error) {
        console.error('Error recording event:', error);
      }
    }
  };

  const getSelectedEventType = () => {
    return eventTypes.find(t => t.id === selectedType);
  };

  const scrollToFooter = () => {
    // Scroll to footer after a short delay to ensure layout is complete
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({animated: true});
    }, 100);
  };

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
        <View style={styles.safeAreaContainer}>
          <View style={styles.modalContainer}>
            <View style={styles.modalContent}>
              <View style={styles.handle} />
              <View style={styles.header}>
                <Text variant="heading">Record events</Text>
                
              </View>

              <ScrollView
                ref={scrollViewRef}
                style={styles.scrollView}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}>
                <View style={styles.eventTypesGrid}>
                  {eventTypes.map(type => (
                    <TouchableOpacity
                      key={type.id}
                      style={[
                        styles.eventTypeButton,
                        {
                          backgroundColor: type.color,
                          opacity: selectedType === type.id ? 1 : 0.7,
                          transform: [
                            {scale: selectedType === type.id ? 1.05 : 1},
                          ],
                        },
                      ]}
                      onPress={() => {
                        setSelectedType(type.id);
                        setValue('');
                        setHours('');
                        setMinutes('');
                        setSeconds('');
                      }}
                      activeOpacity={0.8}>
                      <Text
                        variant="body"
                        style={styles.eventTypeText}
                        bold>
                        {type.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {/* Value Input Section */}
                {selectedType && (() => {
                  const eventType = getSelectedEventType();
                  if (!eventType || !eventType.valueType || eventType.valueType === 'none') {
                    return null;
                  }

                  // Special handling for duration
                  if (eventType.unitType === 'duration') {
                    return (
                      <View style={styles.valueInputContainer}>
                        <View style={styles.valueInputCard}>
                          <Text variant="label" style={styles.valueLabel}>
                            Duration
                          </Text>
                          <DurationPicker
                            hours={hours}
                            minutes={minutes}
                            seconds={seconds}
                            onHoursChange={(h) => {
                              setHours(h);
                              scrollToFooter();
                            }}
                            onMinutesChange={(m) => {
                              setMinutes(m);
                              scrollToFooter();
                            }}
                            onSecondsChange={(s) => {
                              setSeconds(s);
                              scrollToFooter();
                            }}
                          />
                        </View>
                      </View>
                    );
                  }

                  // Special handling for volume
                  if (eventType.unitType === 'volume') {
                    return (
                      <View style={styles.valueInputContainer}>
                        <View style={styles.valueInputCard}>
                          <Text variant="label" style={styles.valueLabel}>
                            Volume
                          </Text>
                          <VolumePicker
                            value={volumeValue}
                            unit={volumeUnit}
                            onValueChange={(v) => {
                              setVolumeValue(v);
                              if (v) scrollToFooter();
                            }}
                            onUnitChange={(u) => {
                              setVolumeUnit(u);
                              scrollToFooter();
                            }}
                          />
                        </View>
                      </View>
                    );
                  }

                  if (eventType.valueType === 'rating') {
                    const selectedRating = value ? parseInt(value) : 0;
                    return (
                      <View style={styles.valueInputContainer}>
                        <View style={styles.valueInputCard}>
                          <Text variant="label" style={styles.valueLabel}>
                            Rating
                          </Text>
                          <View style={styles.starRatingContainer}>
                            {[1, 2, 3, 4, 5].map(star => (
                              <TouchableOpacity
                                key={star}
                                onPress={() => {
                                  setValue(star.toString());
                                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                                  scrollToFooter();
                                }}
                                activeOpacity={0.7}>
                                <Text style={styles.star}>
                                  {star <= selectedRating ? '★' : '☆'}
                                </Text>
                              </TouchableOpacity>
                            ))}
                          </View>
                        </View>
                      </View>
                    );
                  }

                  let placeholder = '';
                  let keyboardType: 'default' | 'numeric' | 'decimal-pad' = 'default';

                  if (eventType.valueType === 'units') {
                    const unitLabel = eventType.unitType ? eventType.unitType.charAt(0).toUpperCase() + eventType.unitType.slice(1) : 'Value';
                    placeholder = `Enter ${unitLabel.toLowerCase()}`;
                    keyboardType = 'decimal-pad';
                  } else if (eventType.valueType === 'size') {
                    placeholder = 'Enter size';
                    keyboardType = 'decimal-pad';
                  } else if (eventType.valueType === 'traffic_lights') {
                    placeholder = 'Enter traffic light status';
                  }

                  return (
                    <View style={styles.valueInputContainer}>
                      <View style={styles.valueInputCard}>
                        <Text variant="label" style={styles.valueLabel}>
                          {eventType.unitType ? eventType.unitType.charAt(0).toUpperCase() + eventType.unitType.slice(1) : 'Value'}
                        </Text>
                        <TextInput
                          value={value}
                          onChangeText={setValue}
                          placeholder={placeholder}
                          placeholderTextColor={theme.colors.textTertiary}
                          keyboardType={keyboardType}
                          autoFocus={false}
                          style={styles.plainInput}
                          returnKeyType="done"
                        />
                      </View>
                    </View>
                  );
                })()}
              </ScrollView>

              <View 
                ref={footerRef}
                style={[styles.footerContainer, {paddingBottom: Math.max(insets.bottom, 16) + 16}]}>
                <View style={styles.footer}>
                  <Button
                    title="Cancel"
                    onPress={onClose}
                    variant="ghost"
                    size="medium"
                    style={styles.cancelButton}
                  />
                  <Button
                    title="Record"
                    onPress={handleRecord}
                    variant="primary"
                    size="large"
                    disabled={!selectedType}
                    style={styles.recordButton}
                  />
                </View>
              </View>
            </View>
          </View>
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
  safeAreaContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    maxHeight: '85%',
  },
  modalContainer: {
    backgroundColor: theme.colors.surfaceElevated,
    borderTopLeftRadius: theme.borderRadius.xl,
    borderTopRightRadius: theme.borderRadius.xl,
    maxHeight: '100%',
    ...theme.shadows.lg,
  },
  modalContent: {
    flex: 1,
    flexDirection: 'column',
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
    flexShrink: 0,
  },
  scrollView: {
    flex: 1,
    minHeight: 0,
  },
  scrollContent: {
    padding: theme.spacing.lg,
  },
  eventTypesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  eventTypeButton: {
    width: '48%',
    aspectRatio: 1.2,
    borderRadius: theme.borderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.md,
  },
  eventTypeText: {
    color: '#FFFFFF',
    fontSize: theme.typography.fontSize.lg,
  },
  valueInputContainer: {
    marginTop: theme.spacing.lg,
  },
  valueInputCard: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    backgroundColor: theme.colors.surface,
  },
  valueLabel: {
    marginBottom: theme.spacing.sm,
  },
  starRatingContainer: {
    flexDirection: 'row',
    gap: theme.spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.spacing.sm,
  },
  star: {
    fontSize: 40,
    color: theme.colors.primary,
    lineHeight: 40,
  },
  plainInput: {
    fontSize: theme.typography.fontSize.md,
    color: theme.colors.text,
    paddingVertical: theme.spacing.sm,
    minHeight: 44,
  },
  footerContainer: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    flexShrink: 0, // Prevent footer from shrinking
  },
  footer: {
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.md,
    flexDirection: 'row',
    gap: theme.spacing.md,
  },
  cancelButton: {
    flex: 1,
  },
  recordButton: {
    flex: 1,
  },
});

export default RecordEventModal;

