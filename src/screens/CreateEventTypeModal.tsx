import React, {useState, useEffect} from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
  ScrollView,
  Animated,
} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import Swipeable from 'react-native-gesture-handler/Swipeable';
import {BottomModal, Text, Button, theme} from '../design-system';
import StorageService from '../services/StorageService';
import {EventType, ValueType, UnitType, SpecificUnit, ValueConfig} from '../types';

interface CreateEventTypeModalProps {
  visible: boolean;
  onClose: () => void;
  onEventTypeCreated: () => void;
  eventType?: EventType; // Optional: if provided, modal is in edit mode
}

const COLORS = theme.colors.eventColors.slice(0, 6);

const VALUE_TYPES: {value: ValueType, label: string, description?: string}[] = [
  {value: 'none', label: 'None', description: 'No value tracking'},
  {value: 'units', label: 'Units', description: 'Measurable quantities'},
  {value: 'rating', label: 'Rating', description: 'Score out of 10'},
  {value: 'size', label: 'Size', description: 'Small, Medium, Large'},
  {value: 'traffic_lights', label: 'Traffic Lights', description: 'Red, Amber, Green'},
];

const UNIT_TYPES: {value: UnitType, label: string, icon?: string}[] = [
  {value: 'volume', label: 'Volume', icon: '🧪'},
  {value: 'duration', label: 'Duration', icon: '⏱️'},
  {value: 'distance', label: 'Distance', icon: '📏'},
  {value: 'weight', label: 'Weight', icon: '⚖️'},
  {value: 'height', label: 'Height', icon: '📐'},
];

// Specific units for each unit type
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
  distance: [
    {value: 'cm', label: 'Centimetres (cm)'},
    {value: 'metres', label: 'Metres (m)'},
    {value: 'km', label: 'Kilometres (km)'},
    {value: 'inches', label: 'Inches (in)'},
    {value: 'feet', label: 'Feet (ft)'},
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

const CreateEventTypeModal: React.FC<CreateEventTypeModalProps> = ({
  visible,
  onClose,
  onEventTypeCreated,
  eventType,
}) => {
  const [formName, setFormName] = useState('');
  const [formColor, setFormColor] = useState(COLORS[0]);
  const [formEmoji, setFormEmoji] = useState('');
  const [valueConfigs, setValueConfigs] = useState<ValueConfig[]>([]);
  
  // State for adding/editing a value config
  const [isAddingValue, setIsAddingValue] = useState(false);
  const [editingValueId, setEditingValueId] = useState<string | null>(null);
  const [newValueType, setNewValueType] = useState<ValueType>('units');
  const [newUnitType, setNewUnitType] = useState<UnitType>('duration');
  const [newSpecificUnit, setNewSpecificUnit] = useState<SpecificUnit>('minutes');
  
  // State for navigation stack and value selection
  const [navigationStack, setNavigationStack] = useState<string[]>([]);
  const [selectedValueTypes, setSelectedValueTypes] = useState<Set<ValueType>>(new Set());
  const [selectedUnitTypes, setSelectedUnitTypes] = useState<Set<UnitType>>(new Set());

  // Debug logging
  useEffect(() => {
    console.log('CreateEventTypeModal visible prop changed to:', visible);
  }, [visible]);

  // Update form when eventType changes (for edit mode)
  useEffect(() => {
    if (eventType) {
      setFormName(eventType.name);
      setFormColor(eventType.color);
      setFormEmoji(eventType.icon || '');
      setValueConfigs(eventType.valueConfigs || []);
    } else {
      setFormName('');
      setFormColor(COLORS[0]);
      setFormEmoji('');
      setValueConfigs([]);
    }
    setIsAddingValue(false);
    setEditingValueId(null);
    setNavigationStack([]);
    setSelectedValueTypes(new Set());
    setSelectedUnitTypes(new Set());
  }, [eventType, visible]);

  // When unit type changes in the value editor, reset specific unit
  useEffect(() => {
    if (newValueType === 'units' && newUnitType) {
      const firstUnit = SPECIFIC_UNITS[newUnitType]?.[0]?.value;
      if (firstUnit) {
        setNewSpecificUnit(firstUnit);
      }
    }
  }, [newUnitType]);

  const generateValueLabel = (valueType: ValueType, unitType?: UnitType, specificUnit?: SpecificUnit): string => {
    if (valueType === 'units' && unitType) {
      // Capitalize first letter
      const unitLabel = unitType.charAt(0).toUpperCase() + unitType.slice(1);
      if (specificUnit) {
        const specificUnitLabel = SPECIFIC_UNITS[unitType]?.find(u => u.value === specificUnit)?.label || specificUnit;
        return `${unitLabel} (${specificUnitLabel})`;
      }
      return unitLabel;
    }
    const typeLabel = VALUE_TYPES.find(vt => vt.value === valueType)?.label || valueType;
    return typeLabel;
  };

  const handleAddValue = () => {
    console.log('handleAddValue called');
    console.log('Selected value types:', Array.from(selectedValueTypes));
    console.log('Selected unit types:', Array.from(selectedUnitTypes));

    if (editingValueId) {
      // Edit mode: update single existing value config
      const label = generateValueLabel(newValueType, newUnitType, newSpecificUnit);
      const newConfig: ValueConfig = {
        id: editingValueId,
        label,
        valueType: newValueType,
        unitType: newValueType === 'units' ? newUnitType : undefined,
        specificUnit: newValueType === 'units' ? newSpecificUnit : undefined,
      };
      setValueConfigs(prev => prev.map(vc => 
        vc.id === editingValueId ? newConfig : vc
      ));
      // Reset form
      setNewValueType('units');
      setNewUnitType('duration');
      setNewSpecificUnit('minutes');
      setIsAddingValue(false);
      setEditingValueId(null);
      setNavigationStack([]);
      setSelectedValueTypes(new Set());
      setSelectedUnitTypes(new Set());
    } else {
      // Add mode: create ValueConfigs for all selected value types
      const newConfigs: ValueConfig[] = [];
      const baseTimestamp = Date.now();
      let counter = 0;
      
      // Add units if selected - create one ValueConfig for each selected unit type
      if (selectedValueTypes.has('units') && selectedUnitTypes.size > 0) {
        selectedUnitTypes.forEach(unitType => {
          // Use the first specific unit for the selected unit type as default
          const defaultSpecificUnit = SPECIFIC_UNITS[unitType]?.[0]?.value || 'minutes';
          const label = generateValueLabel('units', unitType, defaultSpecificUnit);
          newConfigs.push({
            id: `${baseTimestamp}_${counter++}_units_${unitType}`,
            label,
            valueType: 'units',
            unitType: unitType,
            specificUnit: defaultSpecificUnit,
          });
        });
      }
      
      // Add other selected value types
      ['rating', 'size', 'traffic_lights'].forEach(valueType => {
        if (selectedValueTypes.has(valueType as ValueType)) {
          const label = generateValueLabel(valueType as ValueType);
          newConfigs.push({
            id: `${baseTimestamp}_${counter++}_${valueType}`,
            label,
            valueType: valueType as ValueType,
          });
        }
      });

      if (newConfigs.length > 0) {
        console.log('Adding new value configs:', newConfigs);
        setValueConfigs(prev => [...prev, ...newConfigs]);
      }

      // Reset form
      setNewValueType('units');
      setNewUnitType('duration');
      setNewSpecificUnit('minutes');
      setIsAddingValue(false);
      setNavigationStack([]);
      setSelectedValueTypes(new Set());
      setSelectedUnitTypes(new Set());
    }
  };

  const handleDeleteValue = (id: string) => {
    setValueConfigs(prev => prev.filter(vc => vc.id !== id));
  };

  const renderRightActions = (
    progress: Animated.AnimatedInterpolation<number>,
    dragX: Animated.AnimatedInterpolation<number>,
    config: ValueConfig,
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
          onPress={() => handleDeleteValue(config.id)}>
          <Text style={styles.deleteButtonText}>Delete</Text>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  const handleCancelAddValue = () => {
    console.log('handleCancelAddValue called');
    setNewValueType('units');
    setNewUnitType('duration');
    setNewSpecificUnit('minutes');
    setIsAddingValue(false);
    setEditingValueId(null);
    setNavigationStack([]);
    setSelectedValueTypes(new Set());
    setSelectedUnitTypes(new Set());
  };

  // Debug logging for isAddingValue state
  useEffect(() => {
    console.log('isAddingValue changed to:', isAddingValue);
  }, [isAddingValue]);

  // Debug logging for valueConfigs
  useEffect(() => {
    console.log('valueConfigs changed:', valueConfigs);
  }, [valueConfigs]);

  const handleSave = async () => {
    if (!formName.trim()) {
      Alert.alert('Error', 'Please enter an event name');
      return;
    }

    try {
      if (eventType) {
        // Edit mode: update existing event type
        const updatedEventType: EventType = {
          ...eventType,
          name: formName.trim(),
          color: formColor,
          icon: formEmoji.trim() || undefined,
          valueConfigs: valueConfigs.length > 0 ? valueConfigs : undefined,
        };
        const allTypes = await StorageService.getEventTypes();
        const updatedTypes = allTypes.map(t =>
          t.id === eventType.id ? updatedEventType : t
        );
        await StorageService.saveEventTypes(updatedTypes);
      } else {
        // Create mode: add new event type
        const newEventType: EventType = {
          id: Date.now().toString(),
          name: formName.trim(),
          color: formColor,
          icon: formEmoji.trim() || undefined,
          valueConfigs: valueConfigs.length > 0 ? valueConfigs : undefined,
        };
        await StorageService.addEventType(newEventType);
      }
      setFormName('');
      setFormColor(COLORS[0]);
      setFormEmoji('');
      setValueConfigs([]);
      onEventTypeCreated();
      onClose();
    } catch (error) {
      Alert.alert('Error', `Failed to ${eventType ? 'update' : 'create'} event type`);
    }
  };

  return (
    <BottomModal
        visible={visible}
        onClose={isAddingValue ? handleCancelAddValue : onClose}
        title={isAddingValue ? 'Add value' : (eventType ? 'Edit event type' : 'Create event type')}
        subtitle={isAddingValue 
          ? undefined 
          : (eventType ? 'Update the event type details' : 'Add a new type of event to track')}
      footer={
        isAddingValue ? (
          <View style={styles.doneButtonContainer}>
            <Button
              title="Done"
              onPress={handleAddValue}
              variant="primary"
              size="medium"
              fullWidth
            />
          </View>
        ) : (
          <View style={styles.footer}>
            <Button
              title="Cancel"
              onPress={onClose}
              variant="ghost"
              size="medium"
              style={styles.cancelButton}
            />
            <Button
              title={eventType ? 'Save' : 'Create'}
              onPress={handleSave}
              variant="primary"
              size="medium"
              style={styles.saveButton}
              disabled={!formName.trim()}
            />
          </View>
        )
      }>
      {isAddingValue ? (
        // Add Value View  
        <ScrollView showsVerticalScrollIndicator={false}>
          {navigationStack.length === 0 ? (
            // Main menu
            <View style={styles.listContainer}>
              {/* Units - with chevron for navigation and checkbox when selected */}
              <TouchableOpacity
                style={styles.listItem}
                onPress={() => setNavigationStack(['units'])}>
                <View style={styles.listItemLeft}>
                  <View style={styles.listItemTextContainer}>
                    <Text style={styles.listItemTitle}>Units</Text>
                    <Text style={styles.listItemSubtitle}>Measurable quantities</Text>
                  </View>
                </View>
                <View style={styles.listItemRight}>
                  {selectedValueTypes.has('units') && (
                    <View style={[styles.listItemCheckbox, styles.listItemCheckboxSelected, styles.listItemCheckboxSmall, {marginRight: 0}]}>
                      <Text style={styles.listItemCheckmarkSmall}>✓</Text>
                    </View>
                  )}
                  <Text style={styles.listItemChevron}>›</Text>
                </View>
              </TouchableOpacity>

              {/* Rating - selectable */}
              <TouchableOpacity
                style={styles.listItem}
                onPress={() => {
                  const newSet = new Set(selectedValueTypes);
                  if (newSet.has('rating')) {
                    newSet.delete('rating');
                  } else {
                    newSet.add('rating');
                  }
                  setSelectedValueTypes(newSet);
                }}>
                <View style={styles.listItemLeft}>
                  <View style={styles.listItemTextContainer}>
                    <Text style={styles.listItemTitle}>Rating</Text>
                    <Text style={styles.listItemSubtitle}>Score out of 10</Text>
                  </View>
                </View>
                <View style={[
                  styles.listItemCheckbox,
                  selectedValueTypes.has('rating') && styles.listItemCheckboxSelected
                ]}>
                  {selectedValueTypes.has('rating') && (
                    <Text style={styles.listItemCheckmark}>✓</Text>
                  )}
                </View>
              </TouchableOpacity>

              {/* Size - selectable */}
              <TouchableOpacity
                style={styles.listItem}
                onPress={() => {
                  const newSet = new Set(selectedValueTypes);
                  if (newSet.has('size')) {
                    newSet.delete('size');
                  } else {
                    newSet.add('size');
                  }
                  setSelectedValueTypes(newSet);
                }}>
                <View style={styles.listItemLeft}>
                  <View style={styles.listItemTextContainer}>
                    <Text style={styles.listItemTitle}>Size</Text>
                    <Text style={styles.listItemSubtitle}>Small, Medium, Large</Text>
                  </View>
                </View>
                <View style={[
                  styles.listItemCheckbox,
                  selectedValueTypes.has('size') && styles.listItemCheckboxSelected
                ]}>
                  {selectedValueTypes.has('size') && (
                    <Text style={styles.listItemCheckmark}>✓</Text>
                  )}
                </View>
              </TouchableOpacity>

              {/* Traffic lights - selectable */}
              <TouchableOpacity
                style={styles.listItem}
                onPress={() => {
                  const newSet = new Set(selectedValueTypes);
                  if (newSet.has('traffic_lights')) {
                    newSet.delete('traffic_lights');
                  } else {
                    newSet.add('traffic_lights');
                  }
                  setSelectedValueTypes(newSet);
                }}>
                <View style={styles.listItemLeft}>
                  <View style={styles.listItemTextContainer}>
                    <Text style={styles.listItemTitle}>Traffic Lights</Text>
                    <Text style={styles.listItemSubtitle}>Red, Amber, Green</Text>
                  </View>
                </View>
                <View style={[
                  styles.listItemCheckbox,
                  selectedValueTypes.has('traffic_lights') && styles.listItemCheckboxSelected
                ]}>
                  {selectedValueTypes.has('traffic_lights') && (
                    <Text style={styles.listItemCheckmark}>✓</Text>
                  )}
                </View>
              </TouchableOpacity>

              {/* Free text - always selected (required) */}
              <TouchableOpacity
                style={styles.listItem}
                disabled>
                <View style={styles.listItemLeft}>
                  <View style={styles.listItemTextContainer}>
                    <Text style={styles.listItemTitle}>Free text (required)</Text>
                    <Text style={styles.listItemSubtitle}>Add a note to any recorded event</Text>
                  </View>
                </View>
                <View style={[styles.listItemCheckbox, styles.listItemCheckboxDisabled]}>
                  <Text style={styles.listItemCheckmarkDisabled}>✓</Text>
                </View>
              </TouchableOpacity>
            </View>
          ) : navigationStack[0] === 'units' ? (
            // Units submenu
            <View style={styles.listContainer}>
              {/* Back button */}
              <TouchableOpacity
                style={styles.backButton}
                onPress={() => setNavigationStack([])}>
                <Text style={styles.backButtonIcon}>‹</Text>
                <Text style={styles.backButtonText}>Back</Text>
              </TouchableOpacity>

              {UNIT_TYPES.map(ut => (
                <TouchableOpacity
                  key={ut.value}
                  style={styles.listItem}
                  onPress={() => {
                    // Toggle selection for this unit type
                    const newUnitTypesSet = new Set(selectedUnitTypes);
                    if (newUnitTypesSet.has(ut.value)) {
                      newUnitTypesSet.delete(ut.value);
                    } else {
                      newUnitTypesSet.add(ut.value);
                    }
                    setSelectedUnitTypes(newUnitTypesSet);
                    
                    // Update selectedValueTypes - add 'units' if any unit type is selected, remove if none
                    const newValueTypesSet = new Set(selectedValueTypes);
                    if (newUnitTypesSet.size > 0) {
                      newValueTypesSet.add('units');
                    } else {
                      newValueTypesSet.delete('units');
                    }
                    setSelectedValueTypes(newValueTypesSet);
                  }}>
                  <View style={styles.listItemLeft}>
                    {ut.icon && (
                      <Text style={styles.listItemIcon}>{ut.icon}</Text>
                    )}
                    <View style={styles.listItemTextContainer}>
                      <Text style={styles.listItemTitle}>{ut.label}</Text>
                    </View>
                  </View>
                  <View style={[
                    styles.listItemCheckbox,
                    selectedUnitTypes.has(ut.value) && styles.listItemCheckboxSelected
                  ]}>
                    {selectedUnitTypes.has(ut.value) && (
                      <Text style={styles.listItemCheckmark}>✓</Text>
                    )}
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          ) : null}
        </ScrollView>
      ) : (
        // Create Event Type Form
        <>
          <View style={styles.inputSection}>
          <Text variant="label" style={styles.inputLabel}>
            Name
          </Text>
        <View style={styles.nameEmojiRow}>
          <TextInput
            style={[styles.input, styles.nameInput]}
            value={formName}
            onChangeText={setFormName}
            placeholder="Enter event name"
            placeholderTextColor={theme.colors.textTertiary}
            autoFocus
          />
          <View style={styles.emojiInputWrapper}>
            <TextInput
              style={styles.emojiInputShort}
              value={formEmoji}
              onChangeText={setFormEmoji}
              placeholder=""
              maxLength={2}
              keyboardType="default"
            />
            {!formEmoji && (
              <Text style={styles.emojiPlaceholder}>🙂</Text>
            )}
          </View>
        </View>
      </View>

      {/* Values Section */}
      <View style={styles.inputSection}>
        <View style={styles.sectionHeader}>
          <View>
            <Text variant="label" style={styles.inputLabel}>
              Values to track (optional)
            </Text>
            <Text style={styles.sectionDescription}>
              Add mutliple values to record for each event
            </Text>
          </View>
        </View>

        {/* List of added values */}
        {valueConfigs.length > 0 && (
          <GestureHandlerRootView>
            <View style={styles.valueConfigList}>
              {valueConfigs.map(config => (
                <Swipeable
                  key={config.id}
                  renderRightActions={(progress, dragX) =>
                    renderRightActions(progress, dragX, config)
                  }
                  overshootRight={false}
                  friction={1.5}
                  rightThreshold={40}>
                  <View style={styles.valueConfigCard}>
                    <View style={styles.valueConfigInfo}>
                      <Text style={styles.valueConfigLabel}>{config.label}</Text>
                      <Text style={styles.valueConfigType}>
                        {config.valueType === 'units' && config.unitType && config.specificUnit
                          ? `${config.unitType} (${SPECIFIC_UNITS[config.unitType]?.find(u => u.value === config.specificUnit)?.label || config.specificUnit})`
                          : VALUE_TYPES.find(vt => vt.value === config.valueType)?.label}
                      </Text>
                    </View>
                  </View>
                </Swipeable>
              ))}
            </View>
          </GestureHandlerRootView>
        )}

        {/* Add Value Button */}
        <TouchableOpacity 
          style={styles.addValueButton}
          onPress={() => {
            console.log('Add Value button pressed');
            setIsAddingValue(true);
          }}>
          <Text style={styles.addValueButtonText}>+ Add value</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.colorSection}>
        <Text variant="label" style={styles.inputLabel}>
          Color
        </Text>
        <View style={styles.colorGrid}>
          {COLORS.map(color => (
            <TouchableOpacity
              key={color}
              style={[
                styles.colorOption,
                {backgroundColor: color},
                formColor === color && styles.colorOptionSelected,
              ]}
              onPress={() => setFormColor(color)}
            />
          ))}
        </View>
        </View>

        {/* Value Configuration Popover */}
        {isAddingValue && (
          <View style={styles.popoverOverlay}>
        <TouchableOpacity
          style={styles.popoverBackdrop}
          activeOpacity={1}
          onPress={handleCancelAddValue}
        />
        <View style={styles.popoverContent}>
          <ScrollView 
            style={styles.popoverScroll}
            showsVerticalScrollIndicator={false}>
            <Text variant="heading" style={styles.popoverTitle}>
              {editingValueId ? 'Edit value' : 'Add value'}
            </Text>
            <Text style={styles.popoverDescription}>
              Select the type of value to track
            </Text>

            {/* Value Type Selection */}
            <View style={styles.popoverSection}>
              <Text variant="label" style={styles.popoverLabel}>
                Value type
              </Text>
              <View style={styles.valueTypeGrid}>
                {VALUE_TYPES.filter(vt => vt.value !== 'none').map(vt => (
                  <TouchableOpacity
                    key={vt.value}
                    style={[
                      styles.valueTypeCard,
                      newValueType === vt.value && styles.valueTypeCardSelected,
                    ]}
                    onPress={() => setNewValueType(vt.value)}>
                    <Text 
                      style={[
                        styles.valueTypeCardTitle,
                        newValueType === vt.value && styles.valueTypeCardTitleSelected,
                      ]}>
                      {vt.label}
                    </Text>
                    {vt.description && (
                      <Text 
                        style={[
                          styles.valueTypeCardDescription,
                          newValueType === vt.value && styles.valueTypeCardDescriptionSelected,
                        ]}>
                        {vt.description}
                      </Text>
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Unit Category Selection (for Units value type) */}
            {newValueType === 'units' && (
              <>
                <View style={styles.popoverSection}>
                  <Text variant="label" style={styles.popoverLabel}>
                    Unit category
                  </Text>
                  <View style={styles.unitTypeGrid}>
                    {UNIT_TYPES.map(ut => (
                      <TouchableOpacity
                        key={ut.value}
                        style={[
                          styles.unitTypeOption,
                          newUnitType === ut.value && styles.unitTypeOptionSelected,
                        ]}
                        onPress={() => setNewUnitType(ut.value)}>
                        {ut.icon && (
                          <Text style={styles.unitTypeIcon}>{ut.icon}</Text>
                        )}
                        <Text 
                          style={[
                            styles.unitTypeText,
                            newUnitType === ut.value && styles.unitTypeTextSelected,
                          ]}>
                          {ut.label}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                {/* Specific Unit Selection */}
                <View style={styles.popoverSection}>
                  <Text variant="label" style={styles.popoverLabel}>
                    Specific unit
                  </Text>
                  <View style={styles.specificUnitGrid}>
                    {SPECIFIC_UNITS[newUnitType].map(su => (
                      <TouchableOpacity
                        key={su.value}
                        style={[
                          styles.specificUnitOption,
                          newSpecificUnit === su.value && styles.specificUnitOptionSelected,
                        ]}
                        onPress={() => setNewSpecificUnit(su.value)}>
                        <Text 
                          style={[
                            styles.specificUnitText,
                            newSpecificUnit === su.value && styles.specificUnitTextSelected,
                          ]}>
                          {su.label}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              </>
            )}
          </ScrollView>

          {/* Popover Actions */}
          <View style={styles.popoverActions}>
            <Button
              title="Cancel"
              onPress={handleCancelAddValue}
              variant="ghost"
              size="medium"
              style={{flex: 1}}
            />
            <Button
              title={editingValueId ? 'Save' : 'Add Value'}
              onPress={handleAddValue}
              variant="primary"
              size="medium"
              style={{flex: 1}}
            />
          </View>
        </View>
        </View>
        )}
        </>
      )}
    </BottomModal>
  );
};

const styles = StyleSheet.create({
  inputSection: {
    marginBottom: theme.spacing.lg,
  },
  colorSection: {
    marginBottom: 0,
  },
  inputLabel: {
    marginBottom: theme.spacing.xs,
  },
  input: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    fontSize: theme.typography.fontSize.md,
    color: theme.colors.text,
    backgroundColor: theme.colors.background,
    minHeight: 52,
  },
  nameEmojiRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    alignItems: 'center',
  },
  nameInput: {
    flex: 1,
  },
  emojiInputWrapper: {
    position: 'relative',
    width: 60,
    height: 52,
  },
  emojiInputShort: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.md,
    fontSize: 28,
    color: theme.colors.text,
    backgroundColor: theme.colors.background,
    height: 52,
    width: 60,
    textAlign: 'center',
  },
  emojiPlaceholder: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    fontSize: 28,
    textAlign: 'center',
    lineHeight: 52,
    opacity: 0.3,
    pointerEvents: 'none',
  },
  valueTypeGrid: {
    gap: theme.spacing.sm,
    marginTop: theme.spacing.sm,
  },
  valueTypeCard: {
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 2,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    marginBottom: theme.spacing.xs,
  },
  valueTypeCardSelected: {
    backgroundColor: theme.colors.surfaceElevated,
    borderColor: theme.colors.primary,
  },
  valueTypeCardTitle: {
    fontSize: theme.typography.fontSize.md,
    color: theme.colors.text,
    fontWeight: theme.typography.fontWeight.semibold,
    marginBottom: theme.spacing.xs,
  },
  valueTypeCardTitleSelected: {
    color: theme.colors.primary,
  },
  valueTypeCardDescription: {
    fontSize: theme.typography.fontSize.sm,
    color: theme.colors.textSecondary,
  },
  valueTypeCardDescriptionSelected: {
    color: theme.colors.textSecondary,
  },
  unitTypeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.sm,
  },
  unitTypeOption: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 2,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  unitTypeOptionSelected: {
    backgroundColor: theme.colors.surfaceElevated,
    borderColor: theme.colors.primary,
  },
  unitTypeIcon: {
    fontSize: 20,
  },
  unitTypeText: {
    fontSize: theme.typography.fontSize.sm,
    color: theme.colors.text,
    fontWeight: theme.typography.fontWeight.medium,
  },
  unitTypeTextSelected: {
    color: theme.colors.primary,
    fontWeight: theme.typography.fontWeight.semibold,
  },
  specificUnitGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.sm,
  },
  specificUnitOption: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  specificUnitOptionSelected: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  specificUnitText: {
    fontSize: theme.typography.fontSize.sm,
    color: theme.colors.text,
  },
  specificUnitTextSelected: {
    color: '#FFFFFF',
    fontWeight: theme.typography.fontWeight.semibold,
  },
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.md,
    marginTop: theme.spacing.sm,
  },
  colorOption: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  colorOptionSelected: {
    borderColor: theme.colors.text,
    borderWidth: 3,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: theme.spacing.sm,
  },
  sectionDescription: {
    fontSize: theme.typography.fontSize.sm,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.xs,
  },
  valueConfigList: {
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.md,
  },
  valueConfigCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: theme.spacing.md,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  valueConfigInfo: {
    flex: 1,
  },
  valueConfigLabel: {
    fontSize: theme.typography.fontSize.md,
    color: theme.colors.text,
    fontWeight: theme.typography.fontWeight.semibold,
    marginBottom: theme.spacing.xs,
  },
  valueConfigType: {
    fontSize: theme.typography.fontSize.sm,
    color: theme.colors.textSecondary,
  },
  deleteButtonContainer: {
    justifyContent: 'center',
    alignItems: 'flex-end',
    marginBottom: theme.spacing.sm,
    marginRight: theme.spacing.md,
    marginLeft: theme.spacing.sm,
  },
  deleteButton: {
    backgroundColor: theme.colors.error || '#FF3B30',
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
  addValueButton: {
    padding: theme.spacing.md,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 2,
    borderColor: theme.colors.border,
    borderStyle: 'dashed',
    alignItems: 'center',
  },
  addValueButtonText: {
    fontSize: theme.typography.fontSize.md,
    color: theme.colors.primary,
    fontWeight: theme.typography.fontWeight.semibold,
  },
  popoverOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.lg,
    zIndex: 10000,
    elevation: 10000,
  },
  popoverBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  popoverContent: {
    width: '100%',
    maxWidth: 500,
    maxHeight: '80%',
    backgroundColor: theme.colors.surfaceElevated,
    borderRadius: theme.borderRadius.xl,
    ...theme.shadows.lg,
    overflow: 'hidden',
    zIndex: 10001,
    elevation: 10001,
  },
  popoverScroll: {
    maxHeight: '100%',
  },
  popoverTitle: {
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.lg,
    paddingBottom: theme.spacing.xs,
  },
  popoverDescription: {
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.md,
    fontSize: theme.typography.fontSize.sm,
    color: theme.colors.textSecondary,
  },
  popoverSection: {
    paddingHorizontal: theme.spacing.lg,
    marginBottom: theme.spacing.lg,
  },
  popoverLabel: {
    marginBottom: theme.spacing.sm,
  },
  popoverActions: {
    flexDirection: 'row',
    gap: theme.spacing.md,
    padding: theme.spacing.lg,
    paddingTop: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    backgroundColor: theme.colors.surfaceElevated,
  },
  footer: {
    flexDirection: 'row',
    gap: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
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
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  listItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
  },
  listItemIcon: {
    fontSize: 20,
    lineHeight: 24,
  },
  listItemTextContainer: {
    flex: 1,
  },
  listItemTitle: {
    fontSize: theme.typography.fontSize.md,
    color: theme.colors.text,
  },
  listItemSubtitle: {
    fontSize: theme.typography.fontSize.sm,
    color: theme.colors.textSecondary,
  },
  listItemRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    paddingRight: theme.spacing.lg,
  },
  listItemChevron: {
    fontSize: 24,
    color: theme.colors.primary,
    lineHeight: 24,
  },
  listItemCheckboxSmall: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  listItemCheckmarkSmall: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: theme.typography.fontWeight.bold,
    lineHeight: 16,
  },
  listItemCheckbox: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.lg,
  },
  listItemCheckboxSelected: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  listItemCheckboxDisabled: {
    backgroundColor: theme.colors.textTertiary,
    borderColor: theme.colors.textTertiary,
    opacity: 0.5,
  },
  listItemCheckmark: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: theme.typography.fontWeight.bold,
    lineHeight: 20,
  },
  listItemCheckmarkDisabled: {
    color: theme.colors.surfaceElevated,
    fontSize: 18,
    fontWeight: theme.typography.fontWeight.bold,
    lineHeight: 20,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: theme.spacing.md,
    paddingLeft: theme.spacing.lg,
    paddingRight: theme.spacing.lg,
    gap: theme.spacing.xs,
  },
  backButtonIcon: {
    fontSize: 24,
    color: theme.colors.primary,
    lineHeight: 24,
  },
  backButtonText: {
    fontSize: theme.typography.fontSize.md,
    color: theme.colors.primary,
    fontWeight: theme.typography.fontWeight.semibold,
  },
  listContainer: {
    marginHorizontal: -theme.spacing.lg,
  },
  doneButtonContainer: {
    paddingHorizontal: theme.spacing.lg,
  },
});

export default CreateEventTypeModal;

