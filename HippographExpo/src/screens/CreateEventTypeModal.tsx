import React, {useState, useEffect, useRef} from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
  ScrollView,
  Animated,
  Keyboard,
  Dimensions,
  Platform,
  InteractionManager,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import {Ionicons} from '@expo/vector-icons';
import {GestureHandlerRootView, LongPressGestureHandler, PanGestureHandler} from 'react-native-gesture-handler';
import Swipeable from 'react-native-gesture-handler/Swipeable';
import {BottomModal, Text, Button, Card, theme} from '../design-system';
import type {BottomModalRef} from '../design-system';
import StorageService from '../services/StorageService';
import {EventType, ValueType, UnitType, SpecificUnit, ValueConfig, RatingSubType, CustomValueConfig, CustomValueOption, CustomValueSelectionType} from '../types';

interface CreateEventTypeModalProps {
  visible: boolean;
  onClose: () => void;
  onEventTypeCreated: () => void;
  eventType?: EventType; // Optional: if provided, modal is in edit mode
}

const COLORS = theme.colors.eventColors.slice(0, 6);

// List of emojis to randomly select from for new event types
const RANDOM_EMOJIS = [
  '🎯', '⭐', '🔥', '💡', '🌟', '✨', '🎨', '🎭', '🎪', '🎬',
  '🏆', '🎖️', '🏅', '🥇', '🎗️', '🎟️', '🎫', '🎮', '🎲', '🎱',
  '🌍', '🗺️', '🧭', '🏔️', '⛰️', '🌋', '🗻', '🏕️', '🏖️', '🏜️',
  '🏞️', '🏟️', '🏛️', '🏠', '🏡', '🏢', '🏥', '🏦', '🏨', '🏪',
  '🏫', '🏬', '🏭', '🏯', '🏰', '💒', '🗼', '🗽', '⛪', '⛲',
  '🌁', '🌃', '🌆', '🌇', '🌉', '🌊', '🌌', '🌍', '🌎', '🌏',
  '🌑', '🌒', '🌓', '🌔', '🌕', '🌖', '🌗', '🌘', '🌙', '🌚',
  '🌝', '🌞', '🌠', '☀️', '⛅', '☁️', '⛈️', '🌤️', '🌥️', '🌦️',
  '🌧️', '🌨️', '🌩️', '🌪️', '🌫️', '🌬️', '🌀', '🌈', '☂️', '☔',
  '⚡', '❄️', '☃️', '⛄', '☄️', '💧', '🎄', '🎅', '🎁', '🎀',
  '🎂', '🎈', '🎉', '🎊', '🎋', '🎌', '🎍', '🎎', '🎏', '🎐',
  '🎑', '🧧', '⚽', '⚾', '🥎', '🏀', '🏐', '🏈', '🏉', '🎾',
  '🥏', '🎳', '🏏', '🏑', '🏒', '🥍', '🏓', '🏸', '🥊', '🥋',
  '⛳', '⛸️', '🎣', '🎽', '🎿', '🛷', '🥌', '🎯', '🎰', '🃏',
  '🀄', '🎴', '🖼️', '👑', '🎤', '🎧', '🎼', '🎵', '🎶', '🎷',
  '🎸', '🎹', '🎺', '🎻', '🥁', '🎠', '🎡', '🎢',
];

// Get a random emoji from the list
const getRandomEmoji = (): string => {
  return RANDOM_EMOJIS[Math.floor(Math.random() * RANDOM_EMOJIS.length)];
};

const VALUE_TYPES: {value: ValueType, label: string, description?: string}[] = [
  {value: 'none', label: 'None', description: 'No value tracking'},
  {value: 'units', label: 'Units', description: 'Measurable quantities'},
  {value: 'rating', label: 'Rating', description: 'Stars (1 to 5)'},
  {value: 'traffic_lights', label: 'Traffic lights', description: 'Red, Amber, Green'},
  {value: 'custom', label: 'Custom values', description: 'Your own options'},
];

const UNIT_TYPES: {value: UnitType, label: string, icon?: string}[] = [
  {value: 'volume', label: 'Volume', icon: '🧪'},
  {value: 'measurements', label: 'Measurements', icon: '📏'},
  {value: 'distance', label: 'Distance', icon: '🗺️'},
  {value: 'weight', label: 'Weight', icon: '⚖️'},
  {value: 'height', label: 'Height', icon: '📐'},
  {value: 'speed', label: 'Pace', icon: '🐢'},
];

const RATING_SUBTYPES: {value: RatingSubType, label: string}[] = [
  {value: 'stars', label: 'Stars (1 - 5)'},
  {value: 'numbers', label: 'Numbers (1 - 10)'},
  {value: 'levels', label: 'Very low - very high'},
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
    {value: 'cup', label: 'Cups (cup)'},
    {value: 'unit', label: 'Alcohol units (unit)'},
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
  speed: [
    {value: 'min_per_km', label: 'Minutes per km'},
    {value: 'min_per_mile', label: 'Minutes per mile'},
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
  const [focusedOptionId, setFocusedOptionId] = useState<string | null>(null);
  const [selectionTypeExpanded, setSelectionTypeExpanded] = useState(false);
  const [isRequired, setIsRequired] = useState<boolean>(false);
  const [draggedOptionId, setDraggedOptionId] = useState<string | null>(null);
  const [dragStartIndex, setDragStartIndex] = useState<number | null>(null);
  const [lastDragOverIndex, setLastDragOverIndex] = useState<number | null>(null);
  const lastReorderTime = useRef<number>(0);
  const [draggedValueConfigId, setDraggedValueConfigId] = useState<string | null>(null);
  const [valueConfigDragStartY, setValueConfigDragStartY] = useState(0);
  
  // State for navigation stack and value selection
  const [navigationStack, setNavigationStack] = useState<string[]>([]);
  const [selectedValueTypes, setSelectedValueTypes] = useState<Set<ValueType>>(new Set());
  const [selectedUnitTypes, setSelectedUnitTypes] = useState<Set<UnitType>>(new Set());
  const [selectedRatingSubTypes, setSelectedRatingSubTypes] = useState<Set<RatingSubType>>(new Set());
  
  // Refs
  const bottomModalRef = useRef<BottomModalRef>(null);
  const colorScaleAnims = useRef(COLORS.map(() => new Animated.Value(1))).current;
  const optionInputRefs = useRef<Map<string, TextInput>>(new Map());
  const optionInputLayouts = useRef<Map<string, {y: number, height: number}>>(new Map());
  const dragY = useRef(new Animated.Value(0)).current;
  const longPressTimers = useRef<Map<string, NodeJS.Timeout>>(new Map());


  // Load event types and set next color when modal opens for new event type
  useEffect(() => {
    if (visible && !eventType) {
      // Load event types to find the last created one
      StorageService.getEventTypes().then((allEventTypes) => {
        // Filter out preset types (they have isPreset: true or are in preset list)
        const customTypes = allEventTypes.filter(type => !type.isPreset);
        
        if (customTypes.length > 0) {
          // Find the last created event type (by ID timestamp, most recent)
          const sortedByTime = customTypes.sort((a, b) => {
            const aTime = parseInt(a.id) || 0;
            const bTime = parseInt(b.id) || 0;
            return bTime - aTime; // Most recent first
          });
          
          const lastType = sortedByTime[0];
          const lastColor = lastType.color;
          
          // Find the index of the last color in COLORS array
          const lastColorIndex = COLORS.findIndex(c => c === lastColor);
          
          if (lastColorIndex !== -1) {
            // Select the next color in the array (cycle if at end)
            const nextIndex = (lastColorIndex + 1) % COLORS.length;
            setFormColor(COLORS[nextIndex]);
          } else {
            // If color not found in COLORS, use first color
            setFormColor(COLORS[0]);
          }
        } else {
          // No custom types yet, use first color
          setFormColor(COLORS[0]);
        }
      });
    }
  }, [visible, eventType]);

  // Update form when eventType changes (for edit mode)
  useEffect(() => {
    if (eventType) {
      setFormName(eventType.name);
      setFormColor(eventType.color);
      setFormEmoji(eventType.icon || '');
      
      // Convert legacy valueType/unitType to valueConfigs if needed
      if (eventType.valueConfigs && eventType.valueConfigs.length > 0) {
        // Ensure showInList is set: first 3 are true by default, rest are false
        const configsWithShowInList = eventType.valueConfigs.map((config, index) => ({
          ...config,
          showInList: config.showInList !== undefined ? config.showInList : index < 3,
        }));
        setValueConfigs(configsWithShowInList);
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
      setFormEmoji('');
      setValueConfigs([]);
      // Don't reset formColor here - let the previous useEffect handle it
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
      // Special case: show "Pace" instead of "Speed"
      if (unitType === 'speed') {
        return 'Pace';
      }
      // For duration, always use "Duration" regardless of specific unit
      if (unitType === 'duration') {
        return 'Duration';
      }
      // If specific unit is provided, return its label
      if (specificUnit && SPECIFIC_UNITS[unitType]) {
        const specificUnitData = SPECIFIC_UNITS[unitType].find(su => su.value === specificUnit);
        if (specificUnitData) {
          return specificUnitData.label;
        }
      }
      // Otherwise, capitalize first letter of unit type name
      const unitLabel = unitType.charAt(0).toUpperCase() + unitType.slice(1);
      return unitLabel;
    }
    if (valueType === 'rating' && ratingSubType) {
      if (ratingSubType === 'stars') {
        return 'Rating (Stars 1-5)';
      } else if (ratingSubType === 'numbers') {
        return 'Rating (Numbers 1-10)';
      } else if (ratingSubType === 'levels') {
        return 'Rating (Very low - very high)';
      }
    }
    const typeLabel = VALUE_TYPES.find(vt => vt.value === valueType)?.label || valueType;
    return typeLabel;
  };

  // Helper to get a clean display label (removes redundant info for display)
  const getDisplayLabel = (config: ValueConfig): string => {
    if (config.valueType === 'rating') {
      // For rating, show just "Rating" as the main label
      return 'Rating';
    } else if (config.valueType === 'units' && config.label.includes('(')) {
      // For units with parentheses, show just the main part (e.g., "Metres" from "Metres (m)")
      return config.label.split('(')[0].trim();
    }
    // Otherwise, use the full label
    return config.label;
  };

  // Helper to get a subtitle that adds context without duplication
  const getDisplaySubtitle = (config: ValueConfig): string | null => {
    if (config.valueType === 'rating' && config.ratingSubType) {
      // For rating, show the subtype as subtitle (e.g., "Stars (1 - 5)")
      return RATING_SUBTYPES.find(rt => rt.value === config.ratingSubType)?.label || null;
    } else if (config.valueType === 'units' && config.unitType) {
      // For units, show the unit type name (Duration, Volume, etc.) as context
      // Special case: show "Pace" instead of "Speed"
      if (config.unitType === 'speed') {
        return 'Pace';
      }
      return config.unitType.charAt(0).toUpperCase() + config.unitType.slice(1);
    } else if (config.valueType === 'custom') {
      return 'Custom';
    }
    // For traffic_lights, don't show subtitle (label is self-explanatory)
    return null;
  };

  const handleEditValue = (config: ValueConfig) => {
    console.log('handleEditValue called with config:', config);
    
    // Set editing mode
    setEditingValueId(config.id);
    
    // Pre-populate fields based on value type
    setIsRequired(config.required || false);
    if (config.valueType === 'custom') {
      // Handle custom value editing
      setNewOptionLabel(config.label);
      setCustomValueSelectionType(config.customValueConfig?.selectionType || 'single');
      setCustomValueOptions(config.customValueConfig?.options || []);
      setSelectionTypeExpanded(false);
      setNavigationStack(['custom']);
    } else if (config.valueType === 'units' && config.unitType) {
      // Handle units editing
      setNewValueType('units');
      setNewUnitType(config.unitType);
      setNewSpecificUnit(config.specificUnit || 'minutes');
      // Set the unit type as selected so the Done button is enabled
      setSelectedUnitTypes(new Set([config.unitType]));
      // Duration is now a top-level type, don't navigate into sub-screens
      if (config.unitType === 'duration') {
        setNavigationStack([]);
      } else {
        setNavigationStack(['units', config.unitType]);
      }
    } else if (config.valueType === 'rating' && config.ratingSubType) {
      // Handle rating editing
      setNewValueType('rating');
      // Set the rating subtype as selected so the Done button is enabled
      setSelectedRatingSubTypes(new Set([config.ratingSubType]));
      setNavigationStack(['rating']);
    } else {
      // Handle traffic_lights - now under rating parent
      setNewValueType(config.valueType);
      setNavigationStack(['rating']);
    }
    
    // Open the modal
    setIsAddingValue(true);
  };

  const handleAddValue = () => {
    console.log('handleAddValue called');
    console.log('Selected value types:', Array.from(selectedValueTypes));
    console.log('Selected unit types:', Array.from(selectedUnitTypes));

    if (editingValueId) {
      // Edit mode: update single existing value config
      const existingConfig = valueConfigs.find(vc => vc.id === editingValueId);
      let newConfig: ValueConfig;
      
      if (existingConfig?.valueType === 'rating') {
        // For rating types, get the selected rating subtype from the navigation stack
        const ratingSubType = navigationStack.length > 1 ? navigationStack[1] as RatingSubType : existingConfig.ratingSubType;
        let label = 'Rating';
        if (ratingSubType === 'stars') {
          label = 'Rating (Stars 1-5)';
        } else if (ratingSubType === 'numbers') {
          label = 'Rating (Numbers 1-10)';
        } else if (ratingSubType === 'levels') {
          label = 'Rating (Very low - very high)';
        }
        newConfig = {
          id: editingValueId,
          label,
          valueType: 'rating',
          ratingSubType: ratingSubType,
          required: existingConfig?.required || false,
        };
      } else {
        // For units and other types
        const label = generateValueLabel(newValueType, newUnitType, newSpecificUnit);
        newConfig = {
          id: editingValueId,
          label,
          valueType: newValueType,
          unitType: newValueType === 'units' ? newUnitType : undefined,
          specificUnit: newValueType === 'units' ? newSpecificUnit : undefined,
          required: existingConfig?.required || false,
        };
      }
      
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
      setSelectedRatingSubTypes(new Set());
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
            required: false,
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
            label = 'Rating (Very low - very high)';
          }
          newConfigs.push({
            id: `${baseTimestamp}_${counter++}_rating_${ratingSubType}`,
            label,
            valueType: 'rating',
            ratingSubType: ratingSubType,
            required: false,
          });
        });
      }
      
      // Add traffic_lights if selected
      if (selectedValueTypes.has('traffic_lights')) {
        const label = generateValueLabel('traffic_lights');
        newConfigs.push({
          id: `${baseTimestamp}_${counter++}_traffic_lights`,
          label,
          valueType: 'traffic_lights' as ValueType,
          required: false,
        });
      }

      if (newConfigs.length > 0) {
        console.log('Adding new value configs:', newConfigs);
        setValueConfigs(prev => {
          // Set showInList: first 3 total values (including existing) are visible
          const configsWithShowInList = newConfigs.map((config, index) => ({
            ...config,
            showInList: (prev.length + index) < 3, // First 3 total are visible by default
          }));
          return [...prev, ...configsWithShowInList];
        });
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
    setNewValueType('units');
    setNewUnitType('duration');
    setNewSpecificUnit('minutes');
    setIsAddingValue(false);
    setEditingValueId(null);
    setNavigationStack([]);
    setSelectedValueTypes(new Set());
    setSelectedUnitTypes(new Set());
    setSelectedRatingSubTypes(new Set());
    setSelectionTypeExpanded(false);
    setNewOptionLabel('');
    setCustomValueSelectionType('single');
    setCustomValueOptions([]);
    setFocusedOptionId(null);
    setIsRequired(false);
  };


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
        // If no emoji is provided, select a random one
        const emoji = formEmoji.trim() || getRandomEmoji();
        const newEventType: EventType = {
          id: Date.now().toString(),
          name: formName.trim(),
          color: formColor,
          icon: emoji,
          valueConfigs: valueConfigs.length > 0 ? valueConfigs : undefined,
        };
        console.log('Saving new event type:', JSON.stringify(newEventType, null, 2));
        await StorageService.addEventType(newEventType);
      }
      setFormName('');
      // Don't reset formColor - let the useEffect handle selecting next color when modal reopens
      setFormEmoji('');
      setValueConfigs([]);
      onEventTypeCreated();
      onClose();
    } catch (error) {
      console.error('Error saving event type:', error);
      Alert.alert('Error', `Failed to ${eventType ? 'update' : 'create'} event type`);
    }
  };

  // Handle modal close - if we're in add value mode, cancel that first
  const handleModalClose = () => {
    if (isAddingValue) {
      handleCancelAddValue();
    } else {
      onClose();
    }
  };

  return (
    <BottomModal
        ref={bottomModalRef}
        visible={visible}
        onClose={handleModalClose}
        title={isAddingValue ? (editingValueId ? 'Edit value' : 'Add value') : (eventType ? 'Edit event type' : 'Create event type')}
        subtitle={isAddingValue 
          ? undefined 
          : (eventType ? 'Update the event type details' : 'Add a new type of event to track')}
        headerRight={isAddingValue ? (
          <TouchableOpacity
            onPress={handleCancelAddValue}
            style={styles.doneButtonHeader}>
            <Text style={styles.doneButtonHeaderText}>Done</Text>
          </TouchableOpacity>
        ) : undefined}
      footer={
        isAddingValue ? (
          // When adding/editing a value, show custom footer only for custom value configuration
          navigationStack.length === 1 && navigationStack[0] === 'custom' ? (
            // Show Done/Save button on custom value configuration - only if conditions are met
            (() => {
              const hasValidName = newOptionLabel.trim() !== '';
              const needsOptions = customValueSelectionType === 'single' || customValueSelectionType === 'multi';
              const validOptionsCount = customValueOptions.filter(o => o.label.trim() !== '').length;
              // Require at least 2 options for single/multi select types
              const hasEnoughOptions = !needsOptions || validOptionsCount >= 2;
              const shouldShowButton = hasValidName && hasEnoughOptions;
              
              return shouldShowButton ? (
                <View style={styles.doneButtonContainer}>
                  <Button
                    title={editingValueId ? "Save" : "Done"}
                    onPress={() => {
                      if (!newOptionLabel.trim()) {
                        Alert.alert('Error', 'Please enter a name for this value');
                        return;
                      }
                      
                      // For single/multi select types, validate options
                      if (customValueSelectionType === 'single' || customValueSelectionType === 'multi') {
                        const validOptions = customValueOptions.filter(o => o.label.trim() !== '');
                        
                        if (validOptions.length < 2) {
                          Alert.alert('Error', 'Please add at least two options');
                          return;
                        }
                        
                        const newConfig: ValueConfig = {
                          id: editingValueId || (Date.now().toString() + Math.random()),
                          label: newOptionLabel.trim(),
                          valueType: 'custom',
                          customValueConfig: {
                            selectionType: customValueSelectionType,
                            options: validOptions,
                          },
                          required: isRequired,
                        };

                        console.log('Saving custom value config:', JSON.stringify(newConfig, null, 2));
                        
                        if (editingValueId) {
                          // Edit mode: update existing
                          setValueConfigs(prev => prev.map(vc => 
                            vc.id === editingValueId ? newConfig : vc
                          ));
                        } else {
                          // Add mode: create new
                          setValueConfigs(prev => {
                            const updated = [...prev, newConfig];
                            console.log('Updated valueConfigs:', JSON.stringify(updated, null, 2));
                            return updated;
                          });
                        }
                      } else {
                        // For number/text types, no options needed
                        const newConfig: ValueConfig = {
                          id: editingValueId || (Date.now().toString() + Math.random()),
                          label: newOptionLabel.trim(),
                          valueType: 'custom',
                          customValueConfig: {
                            selectionType: customValueSelectionType,
                          },
                          required: isRequired,
                        };

                        console.log('Saving custom value config:', JSON.stringify(newConfig, null, 2));
                        
                        if (editingValueId) {
                          // Edit mode: update existing
                          setValueConfigs(prev => prev.map(vc => 
                            vc.id === editingValueId ? newConfig : vc
                          ));
                        } else {
                          // Add mode: create new
                          setValueConfigs(prev => {
                            const updated = [...prev, newConfig];
                            console.log('Updated valueConfigs:', JSON.stringify(updated, null, 2));
                            return updated;
                          });
                        }
                      }
                      
                      // Reset state
                      setNewOptionLabel('');
                      setCustomValueSelectionType('single');
                      setCustomValueOptions([]);
                      setFocusedOptionId(null);
                      setNavigationStack([]);
                      setEditingValueId(null);
                      setIsAddingValue(false);
                      setSelectionTypeExpanded(false);
                    }}
                    variant="primary"
                    size="medium"
                    fullWidth
                  />
                </View>
              ) : null;
            })()
          ) : null // Hide footer for other add value screens (they have back buttons in the navigation)
        ) : (
          // Main form footer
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
        // Note: We don't use our own ScrollView here - BottomModal already provides one
        // The layout measurements from onLayout are relative to BottomModal's ScrollView content
        <View>
          {navigationStack.length === 0 ? (
            // Main menu
            <View style={[styles.listContainer, styles.mainMenuContainer]}>
              {/* Units - with chevron for navigation and checkbox when selected */}
              <TouchableOpacity
                style={styles.listItem}
                onPress={() => setNavigationStack(['units'])}>
                <View style={styles.listItemLeft}>
                  <Text style={styles.listItemIcon}>🌡️</Text>
                  <View style={styles.listItemTextContainer}>
                    <Text style={styles.listItemTitle}>Units</Text>
                    <Text style={styles.listItemSubtitle}>Measurable quantities</Text>
                  </View>
                </View>
                <View style={styles.listItemRight}>
                  {(() => {
                    // Show checkmark if there are any non-duration, non-speed unit types selected
                    const nonTimeUnits = Array.from(selectedUnitTypes).filter(ut => ut !== 'duration' && ut !== 'speed');
                    return nonTimeUnits.length > 0 && (
                      <View style={[styles.listItemCheckbox, styles.listItemCheckboxSelected, styles.listItemCheckboxSmall, {marginRight: 0}]}>
                        <Text style={styles.listItemCheckmarkSmall}>✓</Text>
                      </View>
                    );
                  })()}
                <Text style={styles.listItemChevron}>›</Text>
                </View>
              </TouchableOpacity>

              {/* Rating - with chevron for navigation */}
              <TouchableOpacity
                style={styles.listItem}
                onPress={() => setNavigationStack(['rating'])}>
                <View style={styles.listItemLeft}>
                  <Text style={styles.listItemIcon}>⭐</Text>
                  <View style={styles.listItemTextContainer}>
                    <Text style={styles.listItemTitle}>Rating</Text>
                    <Text style={styles.listItemSubtitle}>Stars, Traffic Lights</Text>
                  </View>
                </View>
                <View style={styles.listItemRight}>
                  {(selectedRatingSubTypes.size > 0 || (editingValueId && (newValueType === 'traffic_lights' || newValueType === 'rating'))) && (
                    <View style={[styles.listItemCheckbox, styles.listItemCheckboxSelected, styles.listItemCheckboxSmall, {marginRight: 0}]}>
                      <Text style={styles.listItemCheckmarkSmall}>✓</Text>
                    </View>
                  )}
                  <Text style={styles.listItemChevron}>›</Text>
                </View>
              </TouchableOpacity>

              {/* Time - with chevron for navigation */}
              <TouchableOpacity
                style={styles.listItem}
                onPress={() => setNavigationStack(['time'])}>
                <View style={styles.listItemLeft}>
                  <Text style={styles.listItemIcon}>⏱️</Text>
                  <View style={styles.listItemTextContainer}>
                    <Text style={styles.listItemTitle}>Time</Text>
                    <Text style={styles.listItemSubtitle}>Duration, Pace</Text>
                  </View>
                </View>
                <View style={styles.listItemRight}>
                  {(() => {
                    // Show checkmark if duration or pace is selected
                    const hasDuration = selectedUnitTypes.has('duration');
                    const hasPace = selectedUnitTypes.has('speed');
                    return (hasDuration || hasPace) && (
                      <View style={[styles.listItemCheckbox, styles.listItemCheckboxSelected, styles.listItemCheckboxSmall, {marginRight: 0}]}>
                        <Text style={styles.listItemCheckmarkSmall}>✓</Text>
                      </View>
                    );
                  })()}
                  <Text style={styles.listItemChevron}>›</Text>
                </View>
              </TouchableOpacity>

              {/* Custom Values - with chevron for navigation */}
              <TouchableOpacity
                style={styles.listItem}
                onPress={() => {
                  setNavigationStack(['custom']);
                  setSelectionTypeExpanded(false);
                }}>
                <View style={styles.listItemLeft}>
                  <Text style={styles.listItemIcon}>✍️</Text>
                  <View style={styles.listItemTextContainer}>
                    <Text style={styles.listItemTitle}>Custom values</Text>
                    <Text style={styles.listItemSubtitle}>Create your own options</Text>
                  </View>
                </View>
                <View style={styles.listItemRight}>
                  <Text style={styles.listItemChevron}>›</Text>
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
          ) : navigationStack[0] === 'time' && navigationStack.length === 1 ? (
            // Time options selection (Duration, Pace)
            <View style={styles.listContainer}>
              {/* Back button */}
              <TouchableOpacity
                style={styles.backButton}
                onPress={() => setNavigationStack([])}>
                <Text style={styles.backButtonIcon}>‹</Text>
                <Text style={styles.backButtonText}>Back</Text>
              </TouchableOpacity>

              {/* Duration - selectable */}
              <TouchableOpacity
                style={styles.listItem}
                onPress={() => {
                  if (editingValueId) {
                    // In edit mode, update the existing config
                    const existingConfig = valueConfigs.find(vc => vc.id === editingValueId);
                    const updatedConfig: ValueConfig = {
                      id: editingValueId,
                      label: generateValueLabel('units', 'duration', 'minutes'),
                      valueType: 'units',
                      unitType: 'duration',
                      specificUnit: 'minutes',
                      required: existingConfig?.required || false,
                    };
                    setValueConfigs(prev => prev.map(vc => 
                      vc.id === editingValueId ? updatedConfig : vc
                    ));
                  } else {
                    // Add duration value config immediately
                    const label = generateValueLabel('units', 'duration', 'minutes');
                    setValueConfigs(prev => {
                      const newConfig: ValueConfig = {
                        id: Date.now().toString() + Math.random(),
                        label,
                        valueType: 'units',
                        unitType: 'duration',
                        specificUnit: 'minutes',
                        showInList: prev.length < 3, // First 3 are visible by default
                        required: false,
                      };
                      return [...prev, newConfig];
                    });
                  }
                  
                  // Close modal
                  handleCancelAddValue();
                }}>
                <View style={styles.listItemLeft}>
                  <Text style={styles.listItemIcon}>⏱️</Text>
                  <View style={styles.listItemTextContainer}>
                    <Text style={styles.listItemTitle}>Duration</Text>
                    <Text style={styles.listItemSubtitle}>Track time</Text>
                  </View>
                </View>
                <View style={[
                  styles.listItemCheckbox,
                  editingValueId && selectedUnitTypes.has('duration') && styles.listItemCheckboxSelected
                ]}>
                  {editingValueId && selectedUnitTypes.has('duration') ? (
                    <Text style={styles.listItemCheckmark}>✓</Text>
                  ) : (
                    <View style={styles.listItemCheckboxCircle} />
                  )}
                </View>
              </TouchableOpacity>

              {/* Pace - navigate to specific units */}
              <TouchableOpacity
                style={styles.listItem}
                onPress={() => {
                  // Navigate to pace units selection
                  setNavigationStack(['time', 'pace']);
                  setNewUnitType('speed');
                  // Set default specific unit for pace
                  if (SPECIFIC_UNITS['speed'] && SPECIFIC_UNITS['speed'].length > 0) {
                    setNewSpecificUnit(SPECIFIC_UNITS['speed'][0].value);
                  }
                }}>
                <View style={styles.listItemLeft}>
                  <Text style={styles.listItemIcon}>🐢</Text>
                  <View style={styles.listItemTextContainer}>
                    <Text style={styles.listItemTitle}>Pace</Text>
                    <Text style={styles.listItemSubtitle}>Minutes per km or mile</Text>
                  </View>
                </View>
                <View style={styles.listItemRight}>
                  <Text style={styles.listItemChevron}>›</Text>
                </View>
              </TouchableOpacity>
            </View>
          ) : navigationStack[0] === 'time' && navigationStack.length === 2 && navigationStack[1] === 'pace' ? (
            // Pace specific unit selection
            <View style={styles.listContainer}>
              {/* Back button */}
              <TouchableOpacity
                style={styles.backButton}
                onPress={() => setNavigationStack(['time'])}>
                <Text style={styles.backButtonIcon}>‹</Text>
                <Text style={styles.backButtonText}>Back</Text>
              </TouchableOpacity>

              {SPECIFIC_UNITS['speed']?.map(su => {
                const isSelected = editingValueId && newSpecificUnit === su.value;
                
                return (
                  <TouchableOpacity
                    key={su.value}
                    style={styles.listItem}
                    onPress={() => {
                      // Create or update value config with the specific pace unit and close
                      const label = generateValueLabel('units', 'speed', su.value);
                      
                      if (editingValueId) {
                        // In edit mode, update the existing config
                        const existingConfig = valueConfigs.find(vc => vc.id === editingValueId);
                        const updatedConfig: ValueConfig = {
                          id: editingValueId,
                          label,
                          valueType: 'units',
                          unitType: 'speed',
                          specificUnit: su.value,
                          required: existingConfig?.required || false,
                        };
                        setValueConfigs(prev => prev.map(vc => 
                          vc.id === editingValueId ? updatedConfig : vc
                        ));
                      } else {
                        setValueConfigs(prev => {
                          const newConfig: ValueConfig = {
                            id: Date.now().toString() + Math.random(),
                            label,
                            valueType: 'units',
                            unitType: 'speed',
                            specificUnit: su.value,
                            showInList: prev.length < 3, // First 3 are visible by default
                            required: false,
                          };
                          return [...prev, newConfig];
                        });
                      }
                      
                      // Close modal
                      handleCancelAddValue();
                    }}>
                    <View style={styles.listItemLeft}>
                      <View style={styles.listItemTextContainer}>
                        <Text style={styles.listItemTitle}>{su.label}</Text>
                      </View>
                    </View>
                    <View style={[
                      styles.listItemCheckbox,
                      isSelected && styles.listItemCheckboxSelected
                    ]}>
                      {isSelected ? (
                        <Text style={styles.listItemCheckmark}>✓</Text>
                      ) : (
                        <View style={styles.listItemCheckboxCircle} />
                      )}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : navigationStack[0] === 'units' && navigationStack.length === 1 ? (
            // Unit types selection (Volume, Measurements, Distance, Weight, Height)
            <View style={styles.listContainer}>
              {/* Back button */}
              <TouchableOpacity
                style={styles.backButton}
                onPress={() => setNavigationStack([])}>
                <Text style={styles.backButtonIcon}>‹</Text>
                <Text style={styles.backButtonText}>Back</Text>
              </TouchableOpacity>

              {UNIT_TYPES.filter(ut => ut.value !== 'speed').map(ut => (
                <TouchableOpacity
                  key={ut.value}
                  style={styles.listItem}
                  onPress={() => {
                    // Navigate to specific unit selection for unit types
                    setNavigationStack(['units', ut.value]);
                    setNewUnitType(ut.value);
                    // Set default specific unit for this unit type
                    if (SPECIFIC_UNITS[ut.value] && SPECIFIC_UNITS[ut.value].length > 0) {
                      setNewSpecificUnit(SPECIFIC_UNITS[ut.value][0].value);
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
                  <View style={styles.listItemRight}>
                    <Text style={styles.listItemChevron}>›</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          ) : navigationStack[0] === 'rating' && navigationStack.length === 1 ? (
            // Rating options selection (Stars, Numbers, Levels, Size, Traffic Lights)
            <View style={styles.listContainer}>
              {/* Back button */}
              <TouchableOpacity
                style={styles.backButton}
                onPress={() => setNavigationStack([])}>
                <Text style={styles.backButtonIcon}>‹</Text>
                <Text style={styles.backButtonText}>Back</Text>
              </TouchableOpacity>

              {RATING_SUBTYPES.map(subtype => {
                const isSelected = editingValueId && selectedRatingSubTypes.has(subtype.value);
                return (
                  <TouchableOpacity
                    key={subtype.value}
                    style={styles.listItem}
                    onPress={() => {
                      // Add or update rating value config immediately
                      let label = 'Rating';
                      if (subtype.value === 'stars') {
                        label = 'Rating (Stars 1-5)';
                      } else if (subtype.value === 'numbers') {
                        label = 'Rating (Numbers 1-10)';
                      } else if (subtype.value === 'levels') {
                        label = 'Rating (Very low - very high)';
                      }
                      
                      if (editingValueId) {
                        // In edit mode, update the existing config
                        const existingConfig = valueConfigs.find(vc => vc.id === editingValueId);
                        const updatedConfig: ValueConfig = {
                          id: editingValueId,
                          label,
                          valueType: 'rating',
                          ratingSubType: subtype.value,
                          required: existingConfig?.required || false,
                        };
                        setValueConfigs(prev => prev.map(vc => 
                          vc.id === editingValueId ? updatedConfig : vc
                        ));
                      } else {
                        setValueConfigs(prev => {
                          const newConfig: ValueConfig = {
                            id: Date.now().toString() + Math.random(),
                            label,
                            valueType: 'rating',
                            ratingSubType: subtype.value,
                            showInList: prev.length < 3, // First 3 are visible by default
                            required: false,
                          };
                          return [...prev, newConfig];
                        });
                      }
                      
                      // Close modal
                      handleCancelAddValue();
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
                      {isSelected ? (
                        <Text style={styles.listItemCheckmark}>✓</Text>
                      ) : (
                        <View style={styles.listItemCheckboxCircle} />
                      )}
                    </View>
                  </TouchableOpacity>
                );
              })}

              {/* Traffic lights - selectable */}
              <TouchableOpacity
                style={styles.listItem}
                onPress={() => {
                  if (editingValueId) {
                    // In edit mode, update the existing config
                    const existingConfig = valueConfigs.find(vc => vc.id === editingValueId);
                    const updatedConfig: ValueConfig = {
                      id: editingValueId,
                      label: generateValueLabel('traffic_lights'),
                      valueType: 'traffic_lights',
                      required: existingConfig?.required || false,
                    };
                    setValueConfigs(prev => prev.map(vc => 
                      vc.id === editingValueId ? updatedConfig : vc
                    ));
                  } else {
                    // Add traffic lights value config immediately
                    const label = generateValueLabel('traffic_lights');
                    setValueConfigs(prev => {
                      const newConfig: ValueConfig = {
                        id: Date.now().toString() + Math.random(),
                        label,
                        valueType: 'traffic_lights',
                        showInList: prev.length < 3, // First 3 are visible by default
                        required: false,
                      };
                      return [...prev, newConfig];
                    });
                  }
                  
                  // Close modal
                  handleCancelAddValue();
                }}>
                <View style={styles.listItemLeft}>
                  <View style={styles.listItemTextContainer}>
                    <Text style={styles.listItemTitle}>Traffic Lights</Text>
                    <Text style={styles.listItemSubtitle}>Red, Amber, Green</Text>
                  </View>
                </View>
                <View style={[
                  styles.listItemCheckbox,
                  editingValueId && newValueType === 'traffic_lights' && styles.listItemCheckboxSelected
                ]}>
                  {editingValueId && newValueType === 'traffic_lights' ? (
                    <Text style={styles.listItemCheckmark}>✓</Text>
                  ) : (
                    <View style={styles.listItemCheckboxCircle} />
                  )}
                </View>
              </TouchableOpacity>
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
                const isSelected = editingValueId && newSpecificUnit === su.value;
                
                return (
                  <TouchableOpacity
                    key={su.value}
                    style={styles.listItem}
                    onPress={() => {
                      // Create or update value config with the specific unit and close
                      const label = generateValueLabel('units', unitType, su.value);
                      
                      if (editingValueId) {
                        // In edit mode, update the existing config
                        const existingConfig = valueConfigs.find(vc => vc.id === editingValueId);
                        const updatedConfig: ValueConfig = {
                          id: editingValueId,
                          label,
                          valueType: 'units',
                          unitType: unitType,
                          specificUnit: su.value,
                          required: existingConfig?.required || false,
                        };
                        setValueConfigs(prev => prev.map(vc => 
                          vc.id === editingValueId ? updatedConfig : vc
                        ));
                      } else {
                        setValueConfigs(prev => {
                          const newConfig: ValueConfig = {
                            id: Date.now().toString() + Math.random(),
                            label,
                            valueType: 'units',
                            unitType: unitType,
                            specificUnit: su.value,
                            showInList: prev.length < 3, // First 3 are visible by default
                            required: false,
                          };
                          return [...prev, newConfig];
                        });
                      }
                      
                      // Close modal
                      handleCancelAddValue();
                    }}>
                    <View style={styles.listItemLeft}>
                      <View style={styles.listItemTextContainer}>
                        <Text style={styles.listItemTitle}>{su.label}</Text>
                      </View>
                    </View>
                    <View style={[
                      styles.listItemCheckbox,
                      isSelected && styles.listItemCheckboxSelected
                    ]}>
                      {isSelected ? (
                        <Text style={styles.listItemCheckmark}>✓</Text>
                      ) : (
                        <View style={styles.listItemCheckboxCircle} />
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
                onPress={() => {
                  Keyboard.dismiss();
                  setNavigationStack([]);
                  setSelectionTypeExpanded(false);
                }}>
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
                  onBlur={() => Keyboard.dismiss()}
                  onSubmitEditing={() => Keyboard.dismiss()}
                  blurOnSubmit={true}
                />
              </View>

              {/* Selection Type */}
              <View style={styles.customValueSection}>
                <Text variant="label" style={styles.inputLabel}>
                  Selection type
                </Text>
                {!selectionTypeExpanded ? (
                  // Collapsed view - show input-like button
                  <TouchableOpacity
                    style={styles.selectionTypeButton}
                    onPress={() => {
                      Keyboard.dismiss();
                      setSelectionTypeExpanded(true);
                    }}>
                    <Text style={styles.selectionTypeButtonText}>
                      {CUSTOM_SELECTION_TYPES.find(t => t.value === customValueSelectionType)?.label || 'Select...'}
                    </Text>
                    <Ionicons 
                      name="chevron-down" 
                      size={20} 
                      color={theme.colors.textSecondary} 
                    />
                  </TouchableOpacity>
                ) : (
                  // Expanded view - show all options
                  <View style={styles.selectionTypeOptions}>
                    {CUSTOM_SELECTION_TYPES.map((selectionType) => {
                      const isSelected = customValueSelectionType === selectionType.value;
                      return (
                        <TouchableOpacity
                          key={selectionType.value}
                          style={[
                            styles.selectionTypeOption,
                            isSelected && styles.selectionTypeOptionSelected
                          ]}
                          onPress={() => {
                            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                            setCustomValueSelectionType(selectionType.value);
                            setSelectionTypeExpanded(false);
                          }}>
                          <View style={styles.selectionTypeOptionContent}>
                            <Text style={[
                              styles.selectionTypeOptionText,
                              isSelected && styles.selectionTypeOptionTextSelected
                            ]}>
                              {selectionType.label}
                            </Text>
                            {selectionType.description && (
                              <Text style={styles.selectionTypeOptionDescription}>
                                {selectionType.description}
                              </Text>
                            )}
                          </View>
                          {isSelected && (
                            <Ionicons name="checkmark" size={20} color={theme.colors.primary} />
                          )}
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                )}
              </View>

              {/* Options List - Only show for single/multi select types */}
              {(customValueSelectionType === 'single' || customValueSelectionType === 'multi') && (
              <View style={styles.customValueSection}>
                <Text variant="label" style={styles.inputLabel}>
                  Options
                </Text>
                {customValueOptions.map((option, index) => {
                  const isDragging = draggedOptionId === option.id;
                  
                  const dragAnimatedStyle = isDragging ? {
                    transform: [{
                      translateY: dragY,
                    }],
                    zIndex: 1000,
                    elevation: 1000,
                  } : {};
                  
                  return (
                  <Animated.View 
                    key={option.id} 
                    style={[
                      styles.optionInputRow, 
                      isDragging && styles.optionInputRowDragging,
                      dragAnimatedStyle,
                    ]}
                    onLayout={(event) => {
                      const {y, height} = event.nativeEvent.layout;
                      optionInputLayouts.current.set(option.id, {y, height});
                    }}>
                    {/* Drag handle */}
                    <PanGestureHandler
                      enabled={draggedOptionId === option.id || draggedOptionId === null}
                      minPointers={1}
                      onGestureEvent={(event) => {
                        if (draggedOptionId === option.id && dragStartIndex !== null) {
                          const translationY = event.nativeEvent.translationY;
                          dragY.setValue(translationY);
                          
                          // Throttle reordering to reduce flickering (only check every 100ms)
                          const now = Date.now();
                          if (now - lastReorderTime.current < 100) {
                            return;
                          }
                          lastReorderTime.current = now;
                          
                          const draggedLayout = optionInputLayouts.current.get(option.id);
                          
                          if (draggedLayout) {
                            // Calculate the current Y position of the dragged item center
                            const draggedCenterY = draggedLayout.y + draggedLayout.height / 2 + translationY;
                            const currentIndex = customValueOptions.findIndex(o => o.id === option.id);
                            
                            // Find target index by checking which item's center we're closest to
                            let targetIndex = currentIndex;
                            let minDistance = Infinity;
                            
                            for (let i = 0; i < customValueOptions.length; i++) {
                              if (i === currentIndex) continue;
                              
                              const optLayout = optionInputLayouts.current.get(customValueOptions[i].id);
                              if (optLayout) {
                                const optCenterY = optLayout.y + optLayout.height / 2;
                                const distance = Math.abs(draggedCenterY - optCenterY);
                                
                                // If we're closer to this item's center than previous best
                                if (distance < minDistance) {
                                  minDistance = distance;
                                  // If dragged center is above this item's center, insert before
                                  // Otherwise insert after
                                  targetIndex = draggedCenterY < optCenterY ? i : i + 1;
                                }
                              }
                            }
                            
                            // Clamp target index
                            targetIndex = Math.max(0, Math.min(customValueOptions.length - 1, targetIndex));
                            
                            // Only update if we've moved to a different position
                            // Use a threshold to prevent flickering when near boundaries
                            if (targetIndex !== currentIndex && targetIndex !== lastDragOverIndex) {
                              // Additional check: only reorder if we've moved at least half an item height
                              const currentLayout = optionInputLayouts.current.get(customValueOptions[currentIndex].id);
                              const targetLayout = optionInputLayouts.current.get(customValueOptions[targetIndex]?.id);
                              
                              if (currentLayout && (targetLayout || targetIndex === 0 || targetIndex === customValueOptions.length - 1)) {
                                const threshold = currentLayout.height / 2;
                                const actualTranslation = Math.abs(translationY);
                                
                                if (actualTranslation > threshold || Math.abs(targetIndex - currentIndex) > 1) {
                                  setLastDragOverIndex(targetIndex);
                                  setCustomValueOptions(prev => {
                                    const newOptions = [...prev];
                                    const [movedItem] = newOptions.splice(currentIndex, 1);
                                    newOptions.splice(targetIndex, 0, movedItem);
                                    return newOptions;
                                  });
                                  // Update dragStartIndex to the new position
                                  setDragStartIndex(targetIndex);
                                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                                }
                              }
                            }
                          }
                        }
                      }}
                      onHandlerStateChange={(event) => {
                        const state = event.nativeEvent.state;
                        if (state === 2) { // ACTIVE - gesture started
                          // Check if this is a long press (we'll use a timeout instead of LongPressGestureHandler)
                          if (draggedOptionId === null) {
                            // Clear any existing timer for this option
                            const existingTimer = longPressTimers.current.get(option.id);
                            if (existingTimer) {
                              clearTimeout(existingTimer);
                            }
                            
                            // Start long press timer
                            const longPressTimer = setTimeout(() => {
                              Keyboard.dismiss();
                              setDraggedOptionId(option.id);
                              setDragStartIndex(index);
                              setLastDragOverIndex(null);
                              longPressTimers.current.delete(option.id);
                              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                            }, 200);
                            
                            // Store timer in ref
                            longPressTimers.current.set(option.id, longPressTimer);
                          }
                        } else if (state === 5) { // END
                          // Clear long press timer if it exists
                          const timer = longPressTimers.current.get(option.id);
                          if (timer) {
                            clearTimeout(timer);
                            longPressTimers.current.delete(option.id);
                          }
                          
                          if (draggedOptionId === option.id) {
                            // Reset drag state
                            dragY.setValue(0);
                            setDraggedOptionId(null);
                            setDragStartIndex(null);
                            setLastDragOverIndex(null);
                            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                          }
                        } else if (state === 1 || state === 3) { // FAILED or CANCELLED
                          // Clear long press timer if gesture fails
                          const timer = longPressTimers.current.get(option.id);
                          if (timer) {
                            clearTimeout(timer);
                            longPressTimers.current.delete(option.id);
                          }
                        }
                      }}>
                      <View style={styles.dragHandle}>
                        <Ionicons 
                          name="reorder-three-outline" 
                          size={24} 
                          color={isDragging ? theme.colors.primary : theme.colors.textSecondary} 
                        />
                      </View>
                    </PanGestureHandler>
                    <View style={styles.optionEmojiWrapper}>
                      <TextInput
                        style={styles.optionEmojiInput}
                        value={option.emoji || ''}
                        onChangeText={(text) => {
                          setCustomValueOptions(prev => prev.map(o => 
                            o.id === option.id ? {...o, emoji: text} : o
                          ));
                        }}
                        placeholder=""
                        maxLength={10}
                        keyboardType="default"
                        returnKeyType="next"
                        onSubmitEditing={() => {
                          const inputRef = optionInputRefs.current.get(option.id);
                          inputRef?.focus();
                        }}
                      />
                      {!option.emoji && (
                        <Text style={styles.optionEmojiPlaceholder} pointerEvents="none">😊</Text>
                      )}
                    </View>
                    <TextInput
                      ref={(ref) => {
                        if (ref) {
                          optionInputRefs.current.set(option.id, ref);
                        } else {
                          optionInputRefs.current.delete(option.id);
                        }
                      }}
                      style={[styles.input, styles.optionInput]}
                      value={option.label}
                      onChangeText={(text) => {
                        setCustomValueOptions(prev => prev.map(o => 
                          o.id === option.id ? {...o, label: text} : o
                        ));
                      }}
                      placeholder={`Option ${index + 1}`}
                      placeholderTextColor={theme.colors.textTertiary}
                      returnKeyType="done"
                      autoFocus={option.id === focusedOptionId}
                      onFocus={() => {
                        // Scroll to show input with enough space above the Done button
                        // Use requestAnimationFrame to ensure layout is complete, then scroll
                        requestAnimationFrame(() => {
                          requestAnimationFrame(() => {
                            const layout = optionInputLayouts.current.get(option.id);
                            if (layout && bottomModalRef.current) {
                              // Scroll to show the input with padding (100px for button + 20px extra)
                              const targetY = Math.max(0, layout.y - 120);
                              bottomModalRef.current.scrollTo({ y: targetY, animated: true });
                            } else {
                              // Fallback to scrollToEnd if layout not available
                              bottomModalRef.current?.scrollToEnd({ animated: true });
                            }
                          });
                        });
                        if (option.id === focusedOptionId) {
                          setFocusedOptionId(null);
                        }
                      }}
                      onBlur={() => {
                        // Don't dismiss keyboard immediately - let onSubmitEditing handle navigation
                      }}
                      onSubmitEditing={() => {
                        // Focus on the next option field
                        const nextIndex = index + 1;
                        if (nextIndex < customValueOptions.length) {
                          // Focus on next existing option
                          const nextOption = customValueOptions[nextIndex];
                          const nextInputRef = optionInputRefs.current.get(nextOption.id);
                          const nextLayout = optionInputLayouts.current.get(nextOption.id);
                          // Focus the next input
                          nextInputRef?.focus();
                          
                          // Scroll to the specific position of the next input
                          // Use the layout measurement we collected from onLayout on the View wrapper
                          if (bottomModalRef.current) {
                            if (nextLayout) {
                              // Scroll to the input's position with padding for the Done button
                              // The layout.y is relative to BottomModal's ScrollView content
                              const targetY = Math.max(0, nextLayout.y - 120);
                              
                              // Scroll immediately (non-animated for instant positioning)
                              bottomModalRef.current.scrollTo({ y: targetY, animated: false });
                              
                              // Then scroll again with animation after a short delay
                              setTimeout(() => {
                                if (bottomModalRef.current) {
                                  bottomModalRef.current.scrollTo({ y: targetY, animated: true });
                                }
                              }, 50);
                            } else {
                              // Fallback: scroll to end if layout not available
                              bottomModalRef.current.scrollToEnd({ animated: true });
                            }
                          }
                        } else {
                          // Add a new option and focus on it
                          const newOption: CustomValueOption = {
                            id: Date.now().toString() + Math.random(),
                            label: '',
                          };
                          setCustomValueOptions(prev => [...prev, newOption]);
                          setFocusedOptionId(newOption.id);
                          
                          // Scroll to the bottom after a delay to ensure the new input is rendered
                          // The paddingBottom is already adjusted to account for the button
                          setTimeout(() => {
                            bottomModalRef.current?.scrollToEnd({ animated: true });
                            const newInputRef = optionInputRefs.current.get(newOption.id);
                            newInputRef?.focus();
                          }, 100);
                        }
                      }}
                      blurOnSubmit={false}
                    />
                    <TouchableOpacity
                      style={styles.deleteOptionButton}
                      onPress={() => {
                        Keyboard.dismiss();
                        setCustomValueOptions(prev => prev.filter(o => o.id !== option.id));
                      }}>
                      <Ionicons name="close-circle" size={24} color={theme.colors.textTertiary} />
                    </TouchableOpacity>
                  </Animated.View>
                  );
                })}
                
                {/* Add Option Button */}
                <Button
                  title="+ Add option"
                  onPress={() => {
                    Keyboard.dismiss();
                    const newOption: CustomValueOption = {
                      id: Date.now().toString() + Math.random(),
                      label: '',
                    };
                    setCustomValueOptions(prev => [...prev, newOption]);
                    setFocusedOptionId(newOption.id);
                    
                    // Scroll to the bottom after a delay to ensure the new input is rendered and keyboard is showing
                    setTimeout(() => {
                      bottomModalRef.current?.scrollToEnd({ animated: true });
                    }, 400);
                  }}
                  variant="dashed"
                  size="medium"
                  fullWidth
                  style={{marginTop: theme.spacing.sm}}
                />
              </View>
              )}

              {/* Required Toggle */}
              <View style={styles.customValueSection}>
                <TouchableOpacity
                  style={styles.toggleRow}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setIsRequired(!isRequired);
                  }}
                  activeOpacity={0.7}>
                  <View style={styles.toggleRowLeft}>
                    <Text variant="label" style={styles.toggleLabel}>
                      Required
                    </Text>
                    <Text variant="body" color="textSecondary" style={styles.toggleDescription}>
                      This value must be provided when recording an event
                    </Text>
                  </View>
                  <View style={[
                    styles.toggle,
                    isRequired && styles.toggleActive
                  ]}>
                    <View style={[
                      styles.toggleThumb,
                      isRequired && styles.toggleThumbActive
                    ]} />
                  </View>
                </TouchableOpacity>
              </View>
            </View>
          ) : null}
        </View>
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
                maxLength={10}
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
            {valueConfigs.map((config, index) => {
              const isDragging = draggedValueConfigId === config.id;
              const cardContent = (
                <View style={[styles.valueConfigCardWrapper, isDragging && styles.valueConfigCardDragging]}>
                  <TouchableOpacity 
                    style={styles.valueConfigCard}
                    onPress={() => !isDragging && handleEditValue(config)}
                    activeOpacity={0.7}
                    disabled={isDragging}
                    onLongPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                      setDraggedValueConfigId(config.id);
                    }}>
                    <View style={styles.valueConfigDragHandle}>
                      <Ionicons 
                        name="reorder-three-outline" 
                        size={20} 
                        color={theme.colors.textSecondary} 
                      />
                    </View>
                    <View style={styles.valueConfigInfo}>
                      <Text style={styles.valueConfigLabel}>{getDisplayLabel(config)}</Text>
                      {(() => {
                        const subtitle = getDisplaySubtitle(config);
                        if (subtitle) {
                          return <Text style={styles.valueConfigType}>{subtitle}</Text>;
                        }
                        return null;
                      })()}
                    </View>
                    <TouchableOpacity
                      style={styles.valueConfigStarButton}
                      onPress={(e) => {
                        e.stopPropagation();
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        setValueConfigs(prev => prev.map(vc => 
                          vc.id === config.id 
                            ? {...vc, showInList: !(vc.showInList !== undefined ? vc.showInList : index < 3)}
                            : vc
                        ));
                      }}
                      hitSlop={{top: 10, bottom: 10, left: 10, right: 10}}>
                      <Ionicons
                        name={config.showInList !== undefined ? (config.showInList ? 'star' : 'star-outline') : (index < 3 ? 'star' : 'star-outline')}
                        size={22}
                        color={config.showInList !== undefined ? (config.showInList ? theme.colors.warning : theme.colors.textSecondary) : (index < 3 ? theme.colors.warning : theme.colors.textSecondary)}
                      />
                    </TouchableOpacity>
                  </TouchableOpacity>
                </View>
              );

              if (isDragging) {
                return (
                  <PanGestureHandler
                    key={config.id}
                    onGestureEvent={(event) => {
                      if (draggedValueConfigId === config.id) {
                        const currentY = event.nativeEvent.translationY + valueConfigDragStartY;
                        const itemHeight = 80; // Approximate height of value config card
                        const newIndex = Math.round(currentY / itemHeight);
                        const clampedIndex = Math.max(0, Math.min(valueConfigs.length - 1, index + newIndex));
                        
                        if (clampedIndex !== index && clampedIndex >= 0 && clampedIndex < valueConfigs.length) {
                          setValueConfigs(prev => {
                            const newConfigs = [...prev];
                            const [movedItem] = newConfigs.splice(index, 1);
                            newConfigs.splice(clampedIndex, 0, movedItem);
                            return newConfigs;
                          });
                        }
                      }
                    }}
                    onHandlerStateChange={(event) => {
                      if (event.nativeEvent.state === 5) { // END
                        setDraggedValueConfigId(null);
                        setValueConfigDragStartY(0);
                      } else if (event.nativeEvent.state === 2 && draggedValueConfigId === config.id) { // ACTIVE
                        setValueConfigDragStartY(event.nativeEvent.translationY);
                      }
                    }}>
                    {cardContent}
                  </PanGestureHandler>
                );
              }

              return (
                <Swipeable
                  key={config.id}
                  renderRightActions={(progress, dragX) =>
                    renderRightActions(progress, dragX, config)
                  }
                  overshootRight={false}
                  friction={1.5}
                  rightThreshold={40}>
                  {cardContent}
                </Swipeable>
              );
            })}
          </View>
          </GestureHandlerRootView>
        )}

        {/* Add Value Button */}
        <Button
          title="+ Add value"
          onPress={() => {
            console.log('Add Value button pressed');
            setIsAddingValue(true);
          }}
          variant="dashed"
          size="medium"
          fullWidth
        />
      </View>

      <View style={styles.colorSection}>
        <Text variant="label" style={styles.inputLabel}>
          Color
        </Text>
        <View style={styles.colorGrid}>
          {COLORS.map((color, index) => {
            const scale = colorScaleAnims[index];
            
            return (
              <Animated.View
                key={color}
                style={{
                  transform: [{scale}],
                }}>
                <TouchableOpacity
                  style={[
                    styles.colorOption,
                    {backgroundColor: color},
                    formColor === color && styles.colorOptionSelected,
                  ]}
                  onPress={() => {
                    // Haptic feedback
                    if (Platform.OS === 'ios') {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    } else {
                      Haptics.selectionAsync();
                    }
                    
                    // Animate
                    Animated.sequence([
                      Animated.timing(scale, {
                        toValue: 0.85,
                        duration: 100,
                        useNativeDriver: true,
                      }),
                      Animated.spring(scale, {
                        toValue: 1,
                        friction: 3,
                        tension: 40,
                        useNativeDriver: true,
                      }),
                    ]).start();
                    
                    setFormColor(color);
                  }}
                  activeOpacity={0.8}
                />
              </Animated.View>
            );
          })}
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
                    {newUnitType === 'speed' && (
                      <View style={styles.speedNote}>
                        <Text variant="caption" color="textSecondary" style={styles.speedNoteText}>
                          Note: Pace will be auto-calculated from distance and duration. Make sure to add Distance and Duration as separate value inputs.
                        </Text>
                      </View>
                    )}
                  </View>
                </View>
              </>
            )}
          </ScrollView>

          {/* Back Button */}
          <View style={styles.popoverActions}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={handleCancelAddValue}>
              <Text style={styles.backButtonIcon}>‹</Text>
              <Text style={styles.backButtonText}>Back</Text>
            </TouchableOpacity>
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
    backgroundColor: '#131628',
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
    backgroundColor: '#131628',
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
    justifyContent: 'space-between',
    marginTop: theme.spacing.sm,
    paddingHorizontal: theme.spacing.xs,
  },
  colorOption: {
    width: (Dimensions.get('window').width - (theme.spacing.lg * 2) - (theme.spacing.xs * 2)) / 6 - 8,
    height: (Dimensions.get('window').width - (theme.spacing.lg * 2) - (theme.spacing.xs * 2)) / 6 - 8,
    borderRadius: ((Dimensions.get('window').width - (theme.spacing.lg * 2) - (theme.spacing.xs * 2)) / 6 - 8) / 2,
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
  valueConfigCardWrapper: {
    position: 'relative',
  },
  valueConfigCardDragging: {
    opacity: 0.5,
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
  valueConfigDragHandle: {
    marginRight: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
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
  valueConfigStarButton: {
    marginLeft: theme.spacing.sm,
    padding: theme.spacing.xs,
  },
  deleteButtonContainer: {
    justifyContent: 'center',
    alignItems: 'flex-end',
    marginBottom: theme.spacing.sm,
    marginRight: theme.spacing.md,
    marginLeft: theme.spacing.sm,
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
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.xs,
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
  listItemCheckboxCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: theme.colors.border,
    backgroundColor: 'transparent',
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
    paddingVertical: theme.spacing.xs,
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
  mainMenuContainer: {
    marginTop: -theme.spacing.md,
  },
  doneButtonContainer: {
    paddingHorizontal: theme.spacing.lg,
  },
  customValueSection: {
    marginTop: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
    paddingHorizontal: theme.spacing.lg,
  },
  optionInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
  },
  optionInput: {
    flex: 1,
    height: 48,
    paddingVertical: 0,
    paddingTop: 14,
    paddingBottom: 14,
    lineHeight: 20,
  },
  deleteOptionButton: {
    padding: theme.spacing.xs,
  },
  optionEmojiWrapper: {
    position: 'relative',
    width: 48,
    height: 48,
  },
  optionEmojiInput: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: 0,
    paddingVertical: 0,
    fontSize: 24,
    color: theme.colors.text,
    backgroundColor: theme.colors.surface,
    height: 48,
    width: 48,
    textAlign: 'center',
    lineHeight: 32,
    paddingTop: 8,
    paddingBottom: 8,
  },
  optionEmojiPlaceholder: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    fontSize: 24,
    textAlign: 'center',
    lineHeight: 32,
    paddingTop: 8,
    paddingBottom: 8,
    opacity: 0.3,
    pointerEvents: 'none',
  },
  dragHandle: {
    padding: theme.spacing.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionInputRowDragging: {
    opacity: 0.5,
    transform: [{ scale: 1.02 }],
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
  selectionTypeList: {
    flexDirection: 'column',
    gap: theme.spacing.sm,
  },
  selectionTypeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  selectionTypeOptionSelected: {
    borderColor: theme.colors.primary,
  },
  selectionTypeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    fontSize: theme.typography.fontSize.md,
    backgroundColor: '#131628',
    minHeight: 52,
  },
  selectionTypeButtonText: {
    fontSize: theme.typography.fontSize.md,
    color: theme.colors.text,
    flex: 1,
  },
  selectionTypeOptions: {
    marginTop: theme.spacing.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    backgroundColor: theme.colors.surfaceElevated,
    overflow: 'hidden',
  },
  selectionTypeOptionContent: {
    flex: 1,
  },
  selectionTypeOptionText: {
    fontSize: theme.typography.fontSize.md,
    color: theme.colors.text,
  },
  selectionTypeOptionTextSelected: {
    fontWeight: theme.typography.fontWeight.semibold,
    color: theme.colors.primary,
  },
  selectionTypeOptionDescription: {
    fontSize: theme.typography.fontSize.sm,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.xs,
  },
  selectionTypeCard: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    backgroundColor: theme.colors.surface,
  },
  selectionTypeCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  doneButton: {
    padding: theme.spacing.xs,
  },
  doneButtonHeader: {
    paddingVertical: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
  },
  doneButtonHeaderText: {
    fontSize: theme.typography.fontSize.md,
    color: theme.colors.primary,
    fontWeight: theme.typography.fontWeight.semibold,
  },
  speedNote: {
    marginTop: theme.spacing.md,
    padding: theme.spacing.md,
    backgroundColor: theme.colors.surfaceElevated,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  speedNoteText: {
    lineHeight: 20,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: theme.spacing.sm,
  },
  toggleRowLeft: {
    flex: 1,
    marginRight: theme.spacing.md,
  },
  toggleLabel: {
    marginBottom: theme.spacing.xs,
  },
  toggleDescription: {
    fontSize: theme.typography.fontSize.sm,
  },
  toggle: {
    width: 50,
    height: 30,
    borderRadius: 15,
    backgroundColor: theme.colors.border,
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  toggleActive: {
    backgroundColor: theme.colors.primary,
  },
  toggleThumb: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#FFFFFF',
    alignSelf: 'flex-start',
  },
  toggleThumbActive: {
    alignSelf: 'flex-end',
  },
});

export default CreateEventTypeModal;


