import React, {useState, useEffect, useRef} from 'react';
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
import {EventType, ValueType, UnitType, SpecificUnit, ValueConfig, RatingSubType, CustomValueConfig, CustomValueOption, CustomValueSelectionType} from '../types';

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
  {value: 'rating', label: 'Rating', description: 'Stars (1 to 5)'},
  {value: 'size', label: 'Size', description: 'Small, Medium, Large'},
  {value: 'traffic_lights', label: 'Traffic Lights', description: 'Red, Amber, Green'},
  {value: 'custom', label: 'Custom Values', description: 'Your own options'},
];

const UNIT_TYPES: {value: UnitType, label: string, icon?: string}[] = [
  {value: 'volume', label: 'Volume', icon: '🧪'},
  {value: 'duration', label: 'Duration', icon: '⏱️'},
  {value: 'distance', label: 'Distance', icon: '📏'},
  {value: 'weight', label: 'Weight', icon: '⚖️'},
  {value: 'height', label: 'Height', icon: '📐'},
];

const RATING_SUBTYPES: {value: RatingSubType, label: string}[] = [
  {value: 'stars', label: 'Stars (1 - 5)'},
  {value: 'numbers', label: 'Numbers (1 - 10)'},
  {value: 'levels', label: 'Very low - Very high'},
];

const CUSTOM_SELECTION_TYPES: {value: CustomValueSelectionType, label: string, description: string}[] = [
  {value: 'single', label: 'Single select', description: 'Choose one option'},
  {value: 'multi', label: 'Multi select', description: 'Choose multiple options'},
  {value: 'number', label: 'Number', description: 'Enter a number'},
  {value: 'text', label: 'Text', description: 'Enter text'},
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
  const [customValueSelectionType, setCustomValueSelectionType] = useState<CustomValueSelectionType>('single');
  const [customValueOptions, setCustomValueOptions] = useState<CustomValueOption[]>([]);
  const [newOptionLabel, setNewOptionLabel] = useState<string>('');
  const [editingOptionId, setEditingOptionId] = useState<string | null>(null);
  
  // State for navigation stack and value selection
  const [navigationStack, setNavigationStack] = useState<string[]>([]);
  const [selectedValueTypes, setSelectedValueTypes] = useState<Set<ValueType>>(new Set());
  const [selectedUnitTypes, setSelectedUnitTypes] = useState<Set<UnitType>>(new Set());
  const [selectedRatingSubTypes, setSelectedRatingSubTypes] = useState<Set<RatingSubType>>(new Set());
  
  // Refs
  const scrollViewRef = useRef<ScrollView>(null);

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
      
      // Convert legacy valueType/unitType to valueConfigs if needed
      if (eventType.valueConfigs && eventType.valueConfigs.length > 0) {
        setValueConfigs(eventType.valueConfigs);
      } else if (eventType.valueType && eventType.valueType !== 'none') {
        // Convert legacy format to valueConfigs
        const convertedConfigs: ValueConfig[] = [];
        
        if (eventType.valueType === 'units' && eventType.unitType) {
          // Convert unit type to value config
          const specificUnit = eventType.specificUnit || (SPECIFIC_UNITS[eventType.unitType]?.[0]?.value);
          const label = generateValueLabel('units', eventType.unitType, specificUnit);
          convertedConfigs.push({
            id: `${eventType.id}_units`,
            label,
            valueType: 'units',
            unitType: eventType.unitType,
            specificUnit: specificUnit,
          });
        } else if (eventType.valueType === 'rating') {
          // Convert rating to value config (default to stars for backward compatibility)
          convertedConfigs.push({
            id: `${eventType.id}_rating`,
            label: 'Rating (Stars 1-5)',
            valueType: 'rating',
            ratingSubType: 'stars',
          });
        } else {
          // Other value types
          const label = generateValueLabel(eventType.valueType);
          convertedConfigs.push({
            id: `${eventType.id}_${eventType.valueType}`,
            label,
            valueType: eventType.valueType,
          });
        }
        
        setValueConfigs(convertedConfigs);
      } else {
        setValueConfigs([]);
      }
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
    setSelectedRatingSubTypes(new Set());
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

  const generateValueLabel = (valueType: ValueType, unitType?: UnitType, specificUnit?: SpecificUnit, ratingSubType?: RatingSubType): string => {
    if (valueType === 'units' && unitType) {
      // Capitalize first letter - just return the unit type name, not the specific unit
      const unitLabel = unitType.charAt(0).toUpperCase() + unitType.slice(1);
      return unitLabel;
    }
    if (valueType === 'rating' && ratingSubType) {
      if (ratingSubType === 'stars') {
        return 'Rating (Stars 1-5)';
      } else if (ratingSubType === 'numbers') {
        return 'Rating (Numbers 1-10)';
      } else if (ratingSubType === 'levels') {
        return 'Rating (Very low - Very high)';
      }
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
      
      // Add rating subtypes if selected
      if (selectedValueTypes.has('rating') && selectedRatingSubTypes.size > 0) {
        selectedRatingSubTypes.forEach(ratingSubType => {
          let label = 'Rating';
          if (ratingSubType === 'stars') {
            label = 'Rating (Stars 1-5)';
          } else if (ratingSubType === 'numbers') {
            label = 'Rating (Numbers 1-10)';
          } else if (ratingSubType === 'levels') {
            label = 'Rating (Very low - Very high)';
          }
          newConfigs.push({
            id: `${baseTimestamp}_${counter++}_rating_${ratingSubType}`,
            label,
            valueType: 'rating',
            ratingSubType: ratingSubType,
          });
        });
      }
      
      // Add other selected value types
      ['size', 'traffic_lights'].forEach(valueType => {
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
      setSelectedRatingSubTypes(new Set());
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
    setSelectedRatingSubTypes(new Set());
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
        console.log('Saving updated event type:', JSON.stringify(updatedEventType, null, 2));
        // Use updateEventType which handles both preset and custom types
        await StorageService.updateEventType(updatedEventType);
      } else {
        // Create mode: add new event type
        const newEventType: EventType = {
          id: Date.now().toString(),
          name: formName.trim(),
          color: formColor,
          icon: formEmoji.trim() || undefined,
          valueConfigs: valueConfigs.length > 0 ? valueConfigs : undefined,
        };
        console.log('Saving new event type:', JSON.stringify(newEventType, null, 2));
        await StorageService.addEventType(newEventType);
      }
      setFormName('');
      setFormColor(COLORS[0]);
      setFormEmoji('');
      setValueConfigs([]);
      onEventTypeCreated();
      onClose();
    } catch (error) {
      console.error('Error saving event type:', error);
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
        isAddingValue && navigationStack.length === 0 ? (
          // Only show Done button on main menu
          <View style={styles.doneButtonContainer}>
          <Button
            title="Done"
            onPress={handleAddValue}
            variant="primary"
            size="medium"
            fullWidth
          />
          </View>
        ) : isAddingValue && navigationStack.length === 1 && (navigationStack[0] === 'units' || navigationStack[0] === 'rating') ? (
          // Show Done button on unit type or rating subtype selection to go back to main menu
          <View style={styles.doneButtonContainer}>
            <Button
              title="Done"
              onPress={() => setNavigationStack([])}
              variant="primary"
              size="medium"
              fullWidth
            />
          </View>
        ) : isAddingValue && navigationStack.length === 1 && navigationStack[0] === 'custom' ? (
          // Show Done button on custom value configuration
          <View style={styles.doneButtonContainer}>
            <Button
              title="Done"
              onPress={() => {
                if (!newOptionLabel.trim()) {
                  Alert.alert('Error', 'Please enter a name for this value');
                  return;
                }
                
                // For single/multi select types, validate options
                if (customValueSelectionType === 'single' || customValueSelectionType === 'multi') {
                  const validOptions = customValueOptions.filter(o => o.label.trim() !== '');
                  
                  if (validOptions.length === 0) {
                    Alert.alert('Error', 'Please add at least one option');
                    return;
                  }
                  
                  const newConfig: ValueConfig = {
                    id: Date.now().toString() + Math.random(),
                    label: newOptionLabel.trim(),
                    valueType: 'custom',
                    customValueConfig: {
                      selectionType: customValueSelectionType,
                      options: validOptions,
                    },
                  };

                  console.log('Creating custom value config:', JSON.stringify(newConfig, null, 2));
                  setValueConfigs(prev => {
                    const updated = [...prev, newConfig];
                    console.log('Updated valueConfigs:', JSON.stringify(updated, null, 2));
                    return updated;
                  });
                } else {
                  // For number/text types, no options needed
                  const newConfig: ValueConfig = {
                    id: Date.now().toString() + Math.random(),
                    label: newOptionLabel.trim(),
                    valueType: 'custom',
                    customValueConfig: {
                      selectionType: customValueSelectionType,
                    },
                  };

                  console.log('Creating custom value config:', JSON.stringify(newConfig, null, 2));
                  setValueConfigs(prev => {
                    const updated = [...prev, newConfig];
                    console.log('Updated valueConfigs:', JSON.stringify(updated, null, 2));
                    return updated;
                  });
                }
                
                // Reset state
                setNewOptionLabel('');
                setCustomValueSelectionType('single');
                setCustomValueOptions([]);
                setEditingOptionId(null);
                setNavigationStack([]);
              }}
              variant="primary"
              size="medium"
              fullWidth
              disabled={
                !newOptionLabel.trim() || 
                ((customValueSelectionType === 'single' || customValueSelectionType === 'multi') && 
                 customValueOptions.filter(o => o.label.trim() !== '').length === 0)
              }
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
        <ScrollView ref={scrollViewRef} showsVerticalScrollIndicator={false}>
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

              {/* Rating - with chevron for navigation */}
              <TouchableOpacity
                style={styles.listItem}
                onPress={() => setNavigationStack(['rating'])}>
                <View style={styles.listItemLeft}>
                  <View style={styles.listItemTextContainer}>
                    <Text style={styles.listItemTitle}>Rating</Text>
                    <Text style={styles.listItemSubtitle}>Stars (1 to 5)</Text>
                  </View>
                </View>
                <View style={styles.listItemRight}>
                  {selectedRatingSubTypes.size > 0 && (
                    <View style={[styles.listItemCheckbox, styles.listItemCheckboxSelected, styles.listItemCheckboxSmall, {marginRight: 0}]}>
                      <Text style={styles.listItemCheckmarkSmall}>✓</Text>
                    </View>
                  )}
                  <Text style={styles.listItemChevron}>›</Text>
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

              {/* Custom Values - with chevron for navigation */}
              <TouchableOpacity
                style={styles.listItem}
                onPress={() => setNavigationStack(['custom'])}>
                <View style={styles.listItemLeft}>
                  <View style={styles.listItemTextContainer}>
                    <Text style={styles.listItemTitle}>Custom values</Text>
                    <Text style={styles.listItemSubtitle}>Create your own options</Text>
                  </View>
                </View>
                <Text style={styles.listItemChevron}>›</Text>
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
          ) : navigationStack[0] === 'units' && navigationStack.length === 1 ? (
            // Unit types selection (Volume, Duration, Distance, Weight, Height)
            <View style={styles.listContainer}>
              {/* Back button */}
              <TouchableOpacity
                style={styles.backButton}
                onPress={() => setNavigationStack([])}>
                <Text style={styles.backButtonIcon}>‹</Text>
                <Text style={styles.backButtonText}>Back</Text>
              </TouchableOpacity>

              {UNIT_TYPES.map(ut => {
                const isDuration = ut.value === 'duration';
                const isDurationAdded = isDuration && valueConfigs.some(vc => vc.unitType === 'duration');
                
                return (
                <TouchableOpacity
                  key={ut.value}
                  style={styles.listItem}
                  onPress={() => {
                      if (isDuration) {
                        // Duration doesn't need another level - toggle value config
                        if (isDurationAdded) {
                          // Remove duration value config
                          setValueConfigs(prev => prev.filter(vc => vc.unitType !== 'duration'));
                    } else {
                          // Add duration value config
                          const label = generateValueLabel('units', 'duration', 'minutes');
                          const newConfig: ValueConfig = {
                            id: Date.now().toString() + Math.random(),
                            label,
                            valueType: 'units',
                            unitType: 'duration',
                            specificUnit: 'minutes', // Default to minutes
                          };
                          setValueConfigs(prev => [...prev, newConfig]);
                        }
                      } else {
                        // Navigate to specific unit selection for other unit types
                        setNavigationStack(['units', ut.value]);
                        setNewUnitType(ut.value);
                        // Set default specific unit for this unit type
                        if (SPECIFIC_UNITS[ut.value] && SPECIFIC_UNITS[ut.value].length > 0) {
                          setNewSpecificUnit(SPECIFIC_UNITS[ut.value][0].value);
                        }
                    }
                  }}>
                  <View style={styles.listItemLeft}>
                    {ut.icon && (
                      <Text style={styles.listItemIcon}>{ut.icon}</Text>
                    )}
                    <View style={styles.listItemTextContainer}>
                      <Text style={styles.listItemTitle}>{ut.label}</Text>
                    </View>
                  </View>
                    {isDuration ? (
                      // Show checkbox for duration (toggleable) - same position as level 1
                  <View style={[
                    styles.listItemCheckbox,
                        isDurationAdded && styles.listItemCheckboxSelected
                  ]}>
                        {isDurationAdded && (
                      <Text style={styles.listItemCheckmark}>✓</Text>
                    )}
                  </View>
                    ) : (
                      <View style={styles.listItemRight}>
                        <Text style={styles.listItemChevron}>›</Text>
                      </View>
                    )}
                </TouchableOpacity>
                );
              })}
            </View>
          ) : navigationStack[0] === 'rating' && navigationStack.length === 1 ? (
            // Rating subtypes selection (Stars, Numbers, Levels)
            <View style={styles.listContainer}>
              {/* Back button */}
              <TouchableOpacity
                style={styles.backButton}
                onPress={() => setNavigationStack([])}>
                <Text style={styles.backButtonIcon}>‹</Text>
                <Text style={styles.backButtonText}>Back</Text>
              </TouchableOpacity>

              {RATING_SUBTYPES.map(subtype => {
                const isSelected = selectedRatingSubTypes.has(subtype.value);
                
                return (
                  <TouchableOpacity
                    key={subtype.value}
                    style={styles.listItem}
                    onPress={() => {
                      // Toggle selection for this rating subtype
                      const newSet = new Set(selectedRatingSubTypes);
                      if (newSet.has(subtype.value)) {
                        newSet.delete(subtype.value);
                      } else {
                        newSet.add(subtype.value);
                      }
                      setSelectedRatingSubTypes(newSet);
                      
                      // Update selectedValueTypes - add 'rating' if any subtype is selected, remove if none
                      const newValueTypesSet = new Set(selectedValueTypes);
                      if (newSet.size > 0) {
                        newValueTypesSet.add('rating');
                      } else {
                        newValueTypesSet.delete('rating');
                      }
                      setSelectedValueTypes(newValueTypesSet);
                    }}>
                    <View style={styles.listItemLeft}>
                      <View style={styles.listItemTextContainer}>
                        <Text style={styles.listItemTitle}>{subtype.label}</Text>
                      </View>
                    </View>
                    <View style={[
                      styles.listItemCheckbox,
                      isSelected && styles.listItemCheckboxSelected
                    ]}>
                      {isSelected && (
                        <Text style={styles.listItemCheckmark}>✓</Text>
                      )}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : navigationStack[0] === 'units' && navigationStack.length === 2 ? (
            // Specific unit selection (e.g., cm, metres, km, inches, feet, miles for Distance)
            <View style={styles.listContainer}>
              {/* Back button */}
              <TouchableOpacity
                style={styles.backButton}
                onPress={() => setNavigationStack(['units'])}>
                <Text style={styles.backButtonIcon}>‹</Text>
                <Text style={styles.backButtonText}>Back</Text>
              </TouchableOpacity>

              {navigationStack[1] && SPECIFIC_UNITS[navigationStack[1] as UnitType]?.map(su => {
                const unitType = navigationStack[1] as UnitType;
                const unitTypeLabel = UNIT_TYPES.find(ut => ut.value === unitType)?.label || unitType;
                const isAlreadyAdded = valueConfigs.some(
                  vc => vc.unitType === unitType && vc.specificUnit === su.value
                );
                
                return (
                  <TouchableOpacity
                    key={su.value}
                    style={styles.listItem}
                    onPress={() => {
                      if (isAlreadyAdded) {
                        // If already added, remove it
                        setValueConfigs(prev => prev.filter(
                          vc => !(vc.unitType === unitType && vc.specificUnit === su.value)
                        ));
                      } else {
                        // Create value config with the specific unit
                        const label = generateValueLabel('units', unitType, su.value);
                        const newConfig: ValueConfig = {
                          id: Date.now().toString() + Math.random(),
                          label,
                          valueType: 'units',
                          unitType: unitType,
                          specificUnit: su.value,
                        };
                        
                        setValueConfigs(prev => [...prev, newConfig]);
                      }
                    }}>
                    <View style={styles.listItemLeft}>
                      <View style={styles.listItemTextContainer}>
                        <Text style={styles.listItemTitle}>{su.label}</Text>
                      </View>
                    </View>
                    <View style={[
                      styles.listItemCheckbox,
                      isAlreadyAdded && styles.listItemCheckboxSelected
                    ]}>
                      {isAlreadyAdded && (
                        <Text style={styles.listItemCheckmark}>✓</Text>
                      )}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : navigationStack[0] === 'custom' && navigationStack.length === 1 ? (
            // Custom Values configuration
            <View style={styles.listContainer}>
              {/* Back button */}
              <TouchableOpacity
                style={styles.backButton}
                onPress={() => setNavigationStack([])}>
                <Text style={styles.backButtonIcon}>‹</Text>
                <Text style={styles.backButtonText}>Back</Text>
              </TouchableOpacity>

              {/* Value Name Input */}
              <View style={styles.customValueSection}>
                <Text variant="label" style={styles.inputLabel}>
                  Value name
                </Text>
                <TextInput
                  style={styles.input}
                  value={newOptionLabel}
                  onChangeText={setNewOptionLabel}
                  placeholder="e.g., Mood, Weather, Location"
                  placeholderTextColor={theme.colors.textTertiary}
                  returnKeyType="done"
                  autoFocus
                />
              </View>

              {/* Selection Type */}
              <View style={styles.customValueSection}>
                <Text variant="label" style={styles.inputLabel}>
                  Selection Type
                </Text>
                {CUSTOM_SELECTION_TYPES.map((selectionType) => (
                  <TouchableOpacity
                    key={selectionType.value}
                    style={styles.listItem}
                    onPress={() => setCustomValueSelectionType(selectionType.value)}>
                    <View style={styles.listItemLeft}>
                      <View style={styles.listItemTextContainer}>
                        <Text style={styles.listItemTitle}>{selectionType.label}</Text>
                        <Text style={styles.listItemSubtitle}>{selectionType.description}</Text>
                      </View>
                    </View>
                    <View style={[
                      styles.listItemCheckbox,
                      customValueSelectionType === selectionType.value && styles.listItemCheckboxSelected
                    ]}>
                      {customValueSelectionType === selectionType.value && (
                        <Text style={styles.listItemCheckmark}>✓</Text>
                      )}
                    </View>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Options List - Only show for single/multi select types */}
              {(customValueSelectionType === 'single' || customValueSelectionType === 'multi') && (
              <View style={styles.customValueSection}>
                <Text variant="label" style={styles.inputLabel}>
                  Options
                </Text>
                {customValueOptions.map((option, index) => (
                  <Swipeable
                    key={option.id}
                    renderRightActions={() => (
                      <TouchableOpacity
                        style={styles.deleteButton}
                        onPress={() => {
                          setCustomValueOptions(prev => prev.filter(o => o.id !== option.id));
                        }}>
                        <Text style={styles.deleteButtonText}>Delete</Text>
                      </TouchableOpacity>
                    )}
                    overshootRight={false}
                    friction={1.5}>
                    <View style={styles.customOptionItem}>
                      {editingOptionId === option.id ? (
                        <TextInput
                          style={styles.input}
                          value={option.label}
                          onChangeText={(text) => {
                            setCustomValueOptions(prev => prev.map(o => 
                              o.id === option.id ? {...o, label: text} : o
                            ));
                          }}
                          onBlur={() => setEditingOptionId(null)}
                          placeholder={`Option ${index + 1}`}
                          placeholderTextColor={theme.colors.textTertiary}
                          autoFocus
                          returnKeyType="done"
                        />
                      ) : (
                        <TouchableOpacity
                          style={{flex: 1}}
                          onPress={() => setEditingOptionId(option.id)}>
                          <Text style={styles.customOptionText}>
                            {option.label || `Option ${index + 1}`}
                          </Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </Swipeable>
                ))}
                
                {/* Add Option Button */}
                <TouchableOpacity
                  style={styles.addOptionButton}
                  onPress={() => {
                    const newOption: CustomValueOption = {
                      id: Date.now().toString() + Math.random(),
                      label: '',
                    };
                    setCustomValueOptions(prev => [...prev, newOption]);
                    setEditingOptionId(newOption.id);
                    
                    // Scroll to the bottom after a short delay to ensure the new input is rendered
                    setTimeout(() => {
                      scrollViewRef.current?.scrollToEnd({ animated: true });
                    }, 100);
                  }}>
                  <Text style={styles.addOptionButtonText}>+ Add Option</Text>
                </TouchableOpacity>
              </View>
              )}
            </View>
          ) : null}
        </ScrollView>
      ) : (
        // Create Event Type Form
        <>
          <View style={styles.inputSection}>
        <View style={styles.nameEmojiRow}>
          <View style={styles.nameInputContainer}>
            <Text variant="label" style={styles.inputLabel}>
              Name
            </Text>
            <TextInput
              style={[styles.input, styles.nameInput]}
              value={formName}
              onChangeText={setFormName}
              placeholder="Enter event name"
              placeholderTextColor={theme.colors.textTertiary}
              autoFocus={!eventType}
              returnKeyType="done"
            />
          </View>
          <View style={styles.emojiInputContainer}>
            <Text variant="label" style={styles.inputLabel}>
              Emoji
            </Text>
            <View style={styles.emojiInputWrapper}>
              <TextInput
                style={styles.emojiInputShort}
                value={formEmoji}
                onChangeText={setFormEmoji}
                placeholder=""
                maxLength={2}
                keyboardType="default"
                returnKeyType="done"
              />
              {!formEmoji && (
                <Text style={styles.emojiPlaceholder} pointerEvents="none">🙂</Text>
              )}
            </View>
          </View>
        </View>
      </View>

      {/* Values Section */}
      <View style={styles.inputSection}>
        <View style={styles.sectionHeader}>
          <View>
            <Text variant="label" style={styles.inputLabel}>
              Values to record (optional)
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
                        {config.valueType === 'rating' && config.ratingSubType
                          ? RATING_SUBTYPES.find(rt => rt.value === config.ratingSubType)?.label || 'Rating'
                          : config.valueType === 'units' && config.unitType
                          ? config.unitType.charAt(0).toUpperCase() + config.unitType.slice(1)
                          : VALUE_TYPES.find(vt => vt.value === config.valueType)?.label || config.label}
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
    alignItems: 'flex-end',
  },
  nameInputContainer: {
    flex: 1,
  },
  nameInput: {
    flex: 1,
  },
  emojiInputContainer: {
    width: 60,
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
    paddingHorizontal: 0,
    paddingVertical: 12,
    fontSize: 28,
    color: theme.colors.text,
    backgroundColor: theme.colors.background,
    height: 52,
    width: 60,
    textAlign: 'center',
    lineHeight: 28,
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
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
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
  customValueSection: {
    marginBottom: theme.spacing.lg,
    paddingHorizontal: theme.spacing.lg,
  },
  customOptionItem: {
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    marginBottom: theme.spacing.sm,
  },
  customOptionText: {
    fontSize: theme.typography.fontSize.md,
    color: theme.colors.text,
  },
  addOptionButton: {
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    borderWidth: 2,
    borderColor: theme.colors.primary,
    borderStyle: 'dashed',
    alignItems: 'center',
    marginTop: theme.spacing.sm,
  },
  addOptionButtonText: {
    color: theme.colors.primary,
    fontSize: theme.typography.fontSize.md,
    fontWeight: theme.typography.fontWeight.semibold,
  },
});

export default CreateEventTypeModal;

