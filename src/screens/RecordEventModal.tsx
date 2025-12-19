import React, {useState, useEffect, useRef} from 'react';
import {
  Modal,
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Platform,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Picker} from '@react-native-picker/picker';
import {Text, Button, theme} from '../design-system';
import StorageService from '../services/StorageService';
import {EventType, ValueConfig, SpecificUnit, UnitType} from '../types';
import DurationPicker from '../components/DurationPicker';
import * as Haptics from 'expo-haptics';

// Unit labels mapping
const SPECIFIC_UNITS: Record<UnitType, {value: SpecificUnit, label: string}[]> = {
  volume: [
    {value: 'ml', label: 'Millilitres (ml)'},
    {value: 'litres', label: 'Litres (L)'},
  ],
  duration: [
    {value: 'seconds', label: 'Seconds'},
    {value: 'minutes', label: 'Minutes'},
    {value: 'hours', label: 'Hours'},
  ],
  measurements: [
    {value: 'cm', label: 'Centimetres (cm)'},
    {value: 'metres', label: 'Metres (m)'},
    {value: 'inches', label: 'Inches (in)'},
    {value: 'feet', label: 'Feet (ft)'},
  ],
  distance: [
    {value: 'km', label: 'Kilometres (km)'},
    {value: 'miles', label: 'Miles (mi)'},
  ],
  weight: [
    {value: 'kg', label: 'Kilograms (kg)'},
    {value: 'pounds', label: 'Pounds (lb)'},
  ],
  height: [
    {value: 'metric', label: 'Metric (cm/m)'},
    {value: 'imperial', label: 'Imperial (ft/in)'},
  ],
};

const getUnitLabel = (unitType: UnitType, specificUnit: SpecificUnit): string => {
  const units = SPECIFIC_UNITS[unitType];
  const unit = units?.find(u => u.value === specificUnit);
  return unit?.label || specificUnit;
};

const getShortUnitLabel = (unitType: UnitType, specificUnit: SpecificUnit): string => {
  const label = getUnitLabel(unitType, specificUnit);
  // Extract short form from label like "Centimetres (cm)" -> "cm"
  const match = label.match(/\(([^)]+)\)/);
  return match ? match[1] : label;
};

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
  const [values, setValues] = useState<Record<string, string>>({});
  const [hours, setHours] = useState<Record<string, string>>({});
  const [minutes, setMinutes] = useState<Record<string, string>>({});
  const [seconds, setSeconds] = useState<Record<string, string>>({});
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
      setValues({});
      setHours({});
      setMinutes({});
      setSeconds({});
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
        if (!eventType) return;
        
        const newEvent: any = {
          id: Date.now().toString(),
          typeId: selectedType,
          timestamp: Date.now(),
        };
        
        // Handle valueConfigs (new multi-value system)
        if (eventType.valueConfigs && eventType.valueConfigs.length > 0) {
          const eventValues: Record<string, string | number | string[]> = {};
          
          eventType.valueConfigs.forEach(config => {
            const configId = config.id;
            
            // Duration handling
            if (config.valueType === 'units' && config.unitType === 'duration') {
              const h = parseInt(hours[configId] || '0') || 0;
              const m = parseInt(minutes[configId] || '0') || 0;
              const s = parseInt(seconds[configId] || '0') || 0;
              const totalMinutes = h * 60 + m + s / 60;
              
              if (totalMinutes > 0) {
                eventValues[configId] = totalMinutes;
              }
            } else {
              const value = values[configId];
              if (value !== undefined && value !== '') {
                // Convert to number for numeric types
                if (config.valueType === 'rating' || (config.valueType === 'units' && config.unitType)) {
                  const numValue = parseFloat(value);
                  if (!isNaN(numValue)) {
                    eventValues[configId] = numValue;
                  }
                } else {
                  eventValues[configId] = value;
                }
              }
            }
          });
          
          if (Object.keys(eventValues).length > 0) {
            newEvent.values = eventValues;
          }
        } else if (eventType.valueType && eventType.valueType !== 'none') {
          // Legacy single-value support
          if (eventType.unitType === 'duration') {
            const h = parseInt(hours['legacy'] || '0') || 0;
            const m = parseInt(minutes['legacy'] || '0') || 0;
            const s = parseInt(seconds['legacy'] || '0') || 0;
            const totalMinutes = h * 60 + m + s / 60;
            
            if (totalMinutes > 0) {
              newEvent.value = totalMinutes.toString();
              newEvent.unitType = eventType.unitType;
            }
          } else {
            const value = values['legacy'];
            if (value) {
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
                        setValues({});
                        setHours({});
                        setMinutes({});
                        setSeconds({});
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
                  if (!eventType) return null;
                  
                  // Use valueConfigs if available, otherwise fall back to legacy
                  const valueConfigs = eventType.valueConfigs || [];
                  
                  if (valueConfigs.length === 0) {
                    // Legacy support - check if has valueType
                    if (!eventType.valueType || eventType.valueType === 'none') {
                      return null;
                    }
                    
                    // Legacy single value handling
                    if (eventType.unitType === 'duration') {
                      return (
                        <View style={styles.valueInputContainer}>
                          <View style={styles.valueInputCard}>
                            <Text variant="label" style={styles.valueLabel}>
                              Duration
                            </Text>
                            <DurationPicker
                              hours={hours['legacy'] || ''}
                              minutes={minutes['legacy'] || ''}
                              seconds={seconds['legacy'] || ''}
                              onHoursChange={(h) => {
                                setHours({...hours, 'legacy': h});
                                scrollToFooter();
                              }}
                              onMinutesChange={(m) => {
                                setMinutes({...minutes, 'legacy': m});
                                scrollToFooter();
                              }}
                              onSecondsChange={(s) => {
                                setSeconds({...seconds, 'legacy': s});
                                scrollToFooter();
                              }}
                            />
                          </View>
                        </View>
                      );
                    }
                    
                    if (eventType.valueType === 'rating') {
                      const selectedRating = values['legacy'] ? parseInt(values['legacy']) : 0;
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
                                    setValues({...values, 'legacy': star.toString()});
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
                    
                    return (
                      <View style={styles.valueInputContainer}>
                        <View style={styles.valueInputCard}>
                          <Text variant="label" style={styles.valueLabel}>
                            {eventType.unitType ? eventType.unitType.charAt(0).toUpperCase() + eventType.unitType.slice(1) : 'Value'}
                          </Text>
                          <TextInput
                            value={values['legacy'] || ''}
                            onChangeText={(v) => setValues({...values, 'legacy': v})}
                            placeholder="Enter value"
                            placeholderTextColor={theme.colors.textTertiary}
                            keyboardType="decimal-pad"
                            autoFocus={false}
                            style={styles.plainInput}
                            returnKeyType="done"
                          />
                        </View>
                      </View>
                    );
                  }
                  
                  // Render inputs for each valueConfig
                  return (
                    <>
                      {valueConfigs.map(config => {
                        const configId = config.id;
                        const currentValue = values[configId] || '';
                        
                        // Duration handling
                        if (config.valueType === 'units' && config.unitType === 'duration') {
                          return (
                            <View key={configId} style={styles.valueInputContainer}>
                              <View style={styles.valueInputCard}>
                                <Text variant="label" style={styles.valueLabel}>
                                  {config.label}
                                </Text>
                                <DurationPicker
                                  hours={hours[configId] || ''}
                                  minutes={minutes[configId] || ''}
                                  seconds={seconds[configId] || ''}
                                  onHoursChange={(h) => {
                                    setHours({...hours, [configId]: h});
                                    scrollToFooter();
                                  }}
                                  onMinutesChange={(m) => {
                                    setMinutes({...minutes, [configId]: m});
                                    scrollToFooter();
                                  }}
                                  onSecondsChange={(s) => {
                                    setSeconds({...seconds, [configId]: s});
                                    scrollToFooter();
                                  }}
                                />
                              </View>
                            </View>
                          );
                        }
                        
                        // Rating handling
                        if (config.valueType === 'rating' && config.ratingSubType === 'stars') {
                          const selectedRating = currentValue ? parseInt(currentValue) : 0;
                          return (
                            <View key={configId} style={styles.valueInputContainer}>
                              <View style={styles.valueInputCard}>
                                <Text variant="label" style={styles.valueLabel}>
                                  {config.label}
                                </Text>
                                <View style={styles.starRatingContainer}>
                                  {[1, 2, 3, 4, 5].map(star => (
                                    <TouchableOpacity
                                      key={star}
                                      onPress={() => {
                                        setValues({...values, [configId]: star.toString()});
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
                        
                        // Units handling (including measurements) - use number picker
                        // Check if it's a unit type with a specific unit (including measurements)
                        if (config.valueType === 'units' && config.unitType && config.specificUnit) {
                          // Explicitly handle measurements and all other unit types
                          
                          // Handle all unit types including measurements, distance, weight, height, volume
                          const unitLabel = getShortUnitLabel(config.unitType, config.specificUnit);
                          
                          // Determine max value based on unit type
                          let maxValue = 10000;
                          if (config.unitType === 'volume') {
                            maxValue = config.specificUnit === 'litres' ? 100 : 1000;
                          } else if (config.unitType === 'measurements') {
                            maxValue = 10000; // Same as other units
                          } else if (config.unitType === 'distance') {
                            maxValue = config.specificUnit === 'km' || config.specificUnit === 'miles' ? 1000 : 10000;
                          } else if (config.unitType === 'weight') {
                            maxValue = 1000;
                          }
                          
                          const valueArray = Array.from({length: maxValue + 1}, (_, i) => i.toString());
                          
                          return (
                            <View key={configId} style={styles.valueInputContainer}>
                              <View style={styles.valueInputCard}>
                                <Text variant="label" style={styles.valueLabel}>
                                  {config.label} ({unitLabel})
                                </Text>
                                <View style={styles.pickerContainer}>
                                  <Picker
                                    selectedValue={currentValue || '0'}
                                    onValueChange={(v) => {
                                      setValues({...values, [configId]: v});
                                      scrollToFooter();
                                    }}
                                    style={styles.picker}
                                    itemStyle={styles.pickerItem}>
                                    {valueArray.map(v => (
                                      <Picker.Item key={v} label={v} value={v} />
                                    ))}
                                  </Picker>
                                  <Text variant="caption" style={styles.unitLabel}>{unitLabel}</Text>
                                </View>
                              </View>
                            </View>
                          );
                        }
                        
                        // Default text/number input (for custom values, text, etc.)
                        return (
                          <View key={configId} style={styles.valueInputContainer}>
                            <View style={styles.valueInputCard}>
                              <Text variant="label" style={styles.valueLabel}>
                                {config.label}
                              </Text>
                              <TextInput
                                value={currentValue}
                                onChangeText={(v) => setValues({...values, [configId]: v})}
                                placeholder="Enter value"
                                placeholderTextColor={theme.colors.textTertiary}
                                keyboardType={config.valueType === 'size' ? 'decimal-pad' : 'default'}
                                autoFocus={false}
                                style={styles.plainInput}
                                returnKeyType="done"
                              />
                            </View>
                          </View>
                        );
                      })}
                    </>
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
  pickerContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  picker: {
    width: '100%',
    height: Platform.OS === 'ios' ? 150 : 50,
  },
  pickerItem: {
    fontSize: theme.typography.fontSize.lg,
    color: theme.colors.text,
    height: Platform.OS === 'ios' ? 150 : undefined,
  },
  unitLabel: {
    marginTop: Platform.OS === 'ios' ? -theme.spacing.md : theme.spacing.xs,
    color: theme.colors.textSecondary,
    fontWeight: theme.typography.fontWeight.semibold,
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

