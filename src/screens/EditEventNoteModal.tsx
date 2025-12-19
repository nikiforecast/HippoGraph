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
import {Text, Button, theme, Card} from '../design-system';
import StorageService from '../services/StorageService';
import {Event, EventType, UnitType, ValueConfig, RatingSubType, VolumeUnit, SpecificUnit, DistanceUnit, WeightUnit, HeightUnit, MeasurementsUnit, CustomValueConfig, CustomValueOption} from '../types';
import DurationPicker from '../components/DurationPicker';
import {Picker} from '@react-native-picker/picker';

const SCREEN_WIDTH = Dimensions.get('window').width;
const ITEM_WIDTH = 140; // Fixed width for each card
const ITEM_SPACING = 12;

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

const getShortUnitLabel = (unitType: UnitType, specificUnit: SpecificUnit): string => {
  const units = SPECIFIC_UNITS[unitType];
  const unit = units?.find(u => u.value === specificUnit);
  if (!unit) return specificUnit;
  // Extract short form from label like "Centimetres (cm)" -> "cm"
  const match = unit.label.match(/\(([^)]+)\)/);
  return match ? match[1] : unit.label;
};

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
  const [volumeValue, setVolumeValue] = useState<string>('');
  const [volumeUnit, setVolumeUnit] = useState<VolumeUnit>('ml');
  const [distanceValue, setDistanceValue] = useState<string>('');
  const [distanceUnit, setDistanceUnit] = useState<DistanceUnit>('metres');
  const [weightValue, setWeightValue] = useState<string>('');
  const [weightUnit, setWeightUnit] = useState<WeightUnit>('kg');
  const [heightValue, setHeightValue] = useState<string>('');
  const [heightUnit, setHeightUnit] = useState<HeightUnit>('metric');
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  // Multi-value support: store values for each value config by config.id
  const [valueConfigValues, setValueConfigValues] = useState<Record<string, string>>({});
  const [valueConfigDurations, setValueConfigDurations] = useState<Record<string, {hours: string, minutes: string, seconds: string}>>({});
  const [valueConfigVolumes, setValueConfigVolumes] = useState<Record<string, {value: string, unit: VolumeUnit}>>({});
  const [valueConfigDistances, setValueConfigDistances] = useState<Record<string, {value: string, unit: DistanceUnit}>>({});
  const [valueConfigWeights, setValueConfigWeights] = useState<Record<string, {value: string, unit: WeightUnit}>>({});
  const [valueConfigHeights, setValueConfigHeights] = useState<Record<string, {value: string, unit: HeightUnit}>>({});
  const [valueConfigMeasurements, setValueConfigMeasurements] = useState<Record<string, string>>({});
  // Track which Done buttons have been clicked (shows checkmark instead)
  const [doneClicked, setDoneClicked] = useState<Record<string, boolean>>({});
  const [legacyValueDone, setLegacyValueDone] = useState(false);
  // Store original values for comparison in edit mode
  const originalValuesRef = useRef<{
    values: Record<string, string>;
    durations: Record<string, {hours: string, minutes: string, seconds: string}>;
    volumes: Record<string, {value: string, unit: VolumeUnit}>;
    distances: Record<string, {value: string, unit: DistanceUnit}>;
    weights: Record<string, {value: string, unit: WeightUnit}>;
    heights: Record<string, {value: string, unit: HeightUnit}>;
    measurements: Record<string, string>;
  }>({
    values: {},
    durations: {},
    volumes: {},
    distances: {},
    weights: {},
    heights: {},
    measurements: {},
  });
  const insets = useSafeAreaInsets();
  const typeScrollViewRef = useRef<ScrollView>(null);
  const mainScrollViewRef = useRef<ScrollView>(null);
  const hasInitialized = useRef(false);
  const previousVisible = useRef(visible);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const valueConfigPositions = useRef<Record<string, number>>({});
  const noteInputPosition = useRef<number>(0);
  const slideAnim = useRef(new Animated.Value(300)).current;
  const [isClosing, setIsClosing] = useState(false);
  
  // Star animation scales - create refs for all possible stars
  const starScalesRef = useRef<Record<string, Animated.Value[]>>({});
  const getStarScales = (id: string) => {
    if (!starScalesRef.current[id]) {
      starScalesRef.current[id] = [1, 2, 3, 4, 5].map(() => new Animated.Value(1));
    }
    return starScalesRef.current[id];
  };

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
        setDoneClicked({});
        setLegacyValueDone(false);
        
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
    const allTypes = await StorageService.getEventTypes();
    console.log('Loaded event types from storage:', allTypes.length);
    allTypes.forEach(type => {
      if (type.valueConfigs && type.valueConfigs.length > 0) {
        console.log(`Event type "${type.name}" has ${type.valueConfigs.length} value configs:`, JSON.stringify(type.valueConfigs, null, 2));
      }
    });
    const enabled = await StorageService.getEnabledEventTypes();
    
    // Filter to only show enabled types
    let filteredTypes: EventType[];
    if (enabled !== null) {
      // We have saved preferences, use them (even if empty array)
      const enabledSet = new Set(enabled);
      filteredTypes = allTypes.filter(t => enabledSet.has(t.id));
      
      // In edit mode, ensure the current event's type is included even if disabled
      if (!isRecordMode && event?.typeId) {
        const eventType = allTypes.find(t => t.id === event.typeId);
        if (eventType && !filteredTypes.find(t => t.id === event.typeId)) {
          filteredTypes.push(eventType);
        }
      }
    } else {
      // No saved preferences yet, show all (default behavior)
      filteredTypes = allTypes;
    }
    
    setEventTypes(filteredTypes);
    
    // In record mode, auto-select first type if none selected
    if (isRecordMode && !selectedTypeId && filteredTypes.length > 0) {
      setSelectedTypeId(filteredTypes[0].id);
    }
  };

  // Reset value when event type changes
  useEffect(() => {
    if (selectedTypeId && eventTypes.length > 0) {
      const selectedType = eventTypes.find(t => t.id === selectedTypeId);
      
      // Check if this event type uses valueConfigs (multi-value)
      if (selectedType?.valueConfigs && selectedType.valueConfigs.length > 0) {
        // Multi-value event type
        if (isRecordMode && !event) {
          // Reset all value config values
          const newValues: Record<string, string> = {};
          const newDurations: Record<string, {hours: string, minutes: string, seconds: string}> = {};
          const newVolumes: Record<string, {value: string, unit: VolumeUnit}> = {};
          const newDistances: Record<string, {value: string, unit: DistanceUnit}> = {};
          const newWeights: Record<string, {value: string, unit: WeightUnit}> = {};
          const newHeights: Record<string, {value: string, unit: HeightUnit}> = {};
          const newMeasurements: Record<string, string> = {};
          selectedType.valueConfigs.forEach(config => {
            newValues[config.id] = '';
            if (config.unitType === 'duration') {
              newDurations[config.id] = {hours: '', minutes: '', seconds: ''};
            } else if (config.unitType === 'volume') {
              newVolumes[config.id] = {value: '', unit: (config.specificUnit as VolumeUnit) || 'ml'};
            } else if (config.unitType === 'distance') {
              newDistances[config.id] = {value: '', unit: (config.specificUnit as DistanceUnit) || 'metres'};
            } else if (config.unitType === 'weight') {
              newWeights[config.id] = {value: '', unit: (config.specificUnit as WeightUnit) || 'kg'};
            } else if (config.unitType === 'height') {
              newHeights[config.id] = {value: '', unit: (config.specificUnit as HeightUnit) || 'metric'};
            } else if (config.unitType === 'measurements') {
              newMeasurements[config.id] = '';
            }
          });
          setValueConfigValues(newValues);
          setValueConfigDurations(newDurations);
          setValueConfigVolumes(newVolumes);
          setValueConfigDistances(newDistances);
          setValueConfigWeights(newWeights);
          setValueConfigHeights(newHeights);
          setValueConfigMeasurements(newMeasurements);
        } else if (event && event.typeId === selectedTypeId && event.values) {
          // Load existing values from event
          const loadedValues: Record<string, string> = {};
          const loadedDurations: Record<string, {hours: string, minutes: string, seconds: string}> = {};
          const loadedVolumes: Record<string, {value: string, unit: VolumeUnit}> = {};
          const loadedDistances: Record<string, {value: string, unit: DistanceUnit}> = {};
          const loadedWeights: Record<string, {value: string, unit: WeightUnit}> = {};
          const loadedHeights: Record<string, {value: string, unit: HeightUnit}> = {};
          const loadedMeasurements: Record<string, string> = {};
          
          selectedType.valueConfigs.forEach(config => {
            const value = event.values?.[config.id];
            if (config.unitType === 'duration' && value) {
              const totalMinutes = parseFloat(value.toString());
              const h = Math.floor(totalMinutes / 60);
              const m = Math.floor(totalMinutes % 60);
              const s = Math.round((totalMinutes % 1) * 60);
              loadedDurations[config.id] = {
                hours: h > 0 ? h.toString() : '',
                minutes: m > 0 ? m.toString() : '',
                seconds: s > 0 ? s.toString() : '',
              };
              loadedValues[config.id] = '';
            } else if (config.unitType === 'volume' && value) {
              // Volume is stored in ml, convert to display unit
              const numValue = parseFloat(value.toString());
              const unit = config.specificUnit || 'ml';
              loadedVolumes[config.id] = {
                value: unit === 'litres' ? (numValue / 1000).toString() : numValue.toString(),
                unit: unit as VolumeUnit,
              };
              loadedValues[config.id] = '';
            } else if (config.unitType === 'distance' && value) {
              // Distance is stored in cm, convert to display unit
              const numValue = parseFloat(value.toString()); // stored in cm
              const unit = config.specificUnit || 'metres';
              let displayValue = numValue;
              if (unit === 'metres') displayValue = numValue / 100;
              else if (unit === 'km') displayValue = numValue / 100000;
              else if (unit === 'inches') displayValue = numValue / 2.54;
              else if (unit === 'feet') displayValue = numValue / 30.48;
              else if (unit === 'miles') displayValue = numValue / 160934.4;
              loadedDistances[config.id] = {
                value: displayValue.toString(),
                unit: unit as DistanceUnit,
              };
              loadedValues[config.id] = '';
            } else if (config.unitType === 'weight' && value) {
              // Weight is stored in kg, convert to display unit
              const numValue = parseFloat(value.toString()); // stored in kg
              const unit = config.specificUnit || 'kg';
              loadedWeights[config.id] = {
                value: unit === 'pounds' ? (numValue * 2.20462).toString() : numValue.toString(),
                unit: unit as WeightUnit,
              };
              loadedValues[config.id] = '';
            } else if (config.unitType === 'height' && value) {
              // Height is stored in cm, convert to display unit
              const numValue = parseFloat(value.toString()); // stored in cm
              const unit = config.specificUnit || 'metric';
              if (unit === 'imperial') {
                const feet = Math.floor(numValue / 30.48);
                const inches = Math.round((numValue % 30.48) / 2.54);
                loadedHeights[config.id] = {
                  value: `${feet}.${inches}`,
                  unit: unit as HeightUnit,
                };
              } else {
                loadedHeights[config.id] = {
                  value: numValue.toString(),
                  unit: unit as HeightUnit,
                };
              }
              loadedValues[config.id] = '';
            } else if (config.unitType === 'measurements' && value) {
              // Measurements are stored in cm, convert to display unit
              const numValue = parseFloat(value.toString()); // stored in cm
              const unit = config.specificUnit || 'cm';
              let displayValue = numValue;
              if (unit === 'metres') displayValue = numValue / 100;
              else if (unit === 'inches') displayValue = numValue / 2.54;
              else if (unit === 'feet') displayValue = numValue / 30.48;
              loadedMeasurements[config.id] = displayValue.toString();
              loadedValues[config.id] = '';
            } else {
              loadedValues[config.id] = value?.toString() || '';
            }
          });
          setValueConfigValues(loadedValues);
          setValueConfigDurations(loadedDurations);
          setValueConfigVolumes(loadedVolumes);
          setValueConfigDistances(loadedDistances);
          setValueConfigWeights(loadedWeights);
          setValueConfigHeights(loadedHeights);
          setValueConfigMeasurements(loadedMeasurements);
          
          // Store original values for comparison in edit mode
          originalValuesRef.current = {
            values: {...loadedValues},
            durations: {...loadedDurations},
            volumes: {...loadedVolumes},
            distances: {...loadedDistances},
            weights: {...loadedWeights},
            heights: {...loadedHeights},
            measurements: {...loadedMeasurements},
          };
        }
        // Reset legacy single value fields
        setEventValue('');
        setHours('');
        setMinutes('');
        setSeconds('');
        setVolumeValue('');
        setVolumeUnit('ml');
        setDistanceValue('');
        setDistanceUnit('metres');
        setWeightValue('');
        setWeightUnit('kg');
        setHeightValue('');
        setHeightUnit('metric');
      } else {
        // Legacy single value event type
        // If changing to a different event type in record mode, reset value
        if (isRecordMode && !event) {
          setEventValue('');
          setHours('');
          setMinutes('');
          setSeconds('');
          setVolumeValue('');
          setVolumeUnit(selectedType?.specificUnit as VolumeUnit || 'ml');
          setDistanceValue('');
          setDistanceUnit(selectedType?.specificUnit as DistanceUnit || 'metres');
          setWeightValue('');
          setWeightUnit(selectedType?.specificUnit as WeightUnit || 'kg');
          setHeightValue('');
          setHeightUnit(selectedType?.specificUnit as HeightUnit || 'metric');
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
            setVolumeValue('');
            setVolumeUnit('ml');
          } else if (event.unitType === 'volume' && event.value) {
            // Special handling for volume - parse value and unit
            const valueInMl = parseFloat(event.value.toString());
            const unit = event.specificUnit as VolumeUnit || 'ml';
            
            if (unit === 'litres') {
              // Convert from ml to litres
              setVolumeValue((valueInMl / 1000).toString());
            } else {
              setVolumeValue(valueInMl.toString());
            }
            setVolumeUnit(unit);
            setEventValue('');
            setHours('');
            setMinutes('');
            setSeconds('');
            setDistanceValue('');
            setDistanceUnit('metres');
            setWeightValue('');
            setWeightUnit('kg');
            setHeightValue('');
            setHeightUnit('metric');
          } else if (event.unitType === 'distance' && event.value) {
            // Special handling for distance - parse value and unit
            const valueInCm = parseFloat(event.value.toString());
            const unit = event.specificUnit as DistanceUnit || 'metres';
            
            let displayValue = valueInCm;
            if (unit === 'metres') displayValue = valueInCm / 100;
            else if (unit === 'km') displayValue = valueInCm / 100000;
            else if (unit === 'inches') displayValue = valueInCm / 2.54;
            else if (unit === 'feet') displayValue = valueInCm / 30.48;
            else if (unit === 'miles') displayValue = valueInCm / 160934.4;
            
            setDistanceValue(displayValue.toString());
            setDistanceUnit(unit);
            setEventValue('');
            setHours('');
            setMinutes('');
            setSeconds('');
            setVolumeValue('');
            setVolumeUnit('ml');
            setWeightValue('');
            setWeightUnit('kg');
            setHeightValue('');
            setHeightUnit('metric');
          } else if (event.unitType === 'weight' && event.value) {
            // Special handling for weight - parse value and unit
            const valueInKg = parseFloat(event.value.toString());
            const unit = event.specificUnit as WeightUnit || 'kg';
            
            setWeightValue(unit === 'pounds' ? (valueInKg * 2.20462).toString() : valueInKg.toString());
            setWeightUnit(unit);
            setEventValue('');
            setHours('');
            setMinutes('');
            setSeconds('');
            setVolumeValue('');
            setVolumeUnit('ml');
            setDistanceValue('');
            setDistanceUnit('metres');
            setHeightValue('');
            setHeightUnit('metric');
          } else if (event.unitType === 'height' && event.value) {
            // Special handling for height - parse value and unit
            const valueInCm = parseFloat(event.value.toString());
            const unit = event.specificUnit as HeightUnit || 'metric';
            
            if (unit === 'imperial') {
              const feet = Math.floor(valueInCm / 30.48);
              const inches = Math.round((valueInCm % 30.48) / 2.54);
              setHeightValue(`${feet}.${inches}`);
            } else {
              setHeightValue(valueInCm.toString());
            }
            setHeightUnit(unit);
            setEventValue('');
            setHours('');
            setMinutes('');
            setSeconds('');
            setVolumeValue('');
            setVolumeUnit('ml');
            setDistanceValue('');
            setDistanceUnit('metres');
            setWeightValue('');
            setWeightUnit('kg');
          } else {
            setEventValue(event.value?.toString() || '');
            setHours('');
            setMinutes('');
            setSeconds('');
            setVolumeValue('');
            setVolumeUnit('ml');
            setDistanceValue('');
            setDistanceUnit('metres');
            setWeightValue('');
            setWeightUnit('kg');
            setHeightValue('');
            setHeightUnit('metric');
          }
          
          if (event.unitType) {
            setSelectedUnitType(event.unitType);
          }
        }
        // Reset multi-value fields
        setValueConfigValues({});
        setValueConfigDurations({});
        setValueConfigVolumes({});
        setValueConfigDistances({});
        setValueConfigWeights({});
        setValueConfigHeights({});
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
      
      // Check if this is a multi-value event type (has valueConfigs)
      let values: Record<string, string | number> | undefined;
      let value: string | number | undefined;
      let unitType: UnitType | undefined;
      let specificUnit: SpecificUnit | undefined;
      
      if (selectedType?.valueConfigs && selectedType.valueConfigs.length > 0) {
        // Multi-value event type - build values object
        values = {};
        selectedType.valueConfigs.forEach(config => {
          if (config.unitType === 'duration') {
            const duration = valueConfigDurations[config.id];
            if (duration) {
              const h = parseInt(duration.hours) || 0;
              const m = parseInt(duration.minutes) || 0;
              const s = parseInt(duration.seconds) || 0;
              const totalMinutes = h * 60 + m + s / 60;
              if (totalMinutes > 0) {
                values![config.id] = totalMinutes;
              }
            }
          } else if (config.unitType === 'volume') {
            const volume = valueConfigVolumes[config.id];
            if (volume && volume.value) {
              const numValue = parseFloat(volume.value);
              if (numValue > 0) {
                // Convert to ml if needed (litres * 1000)
                const unit = config.specificUnit || 'ml';
                const valueInMl = unit === 'litres' ? numValue * 1000 : numValue;
                values![config.id] = valueInMl;
              }
            }
          } else if (config.unitType === 'distance') {
            const distance = valueConfigDistances[config.id];
            if (distance && distance.value) {
              const numValue = parseFloat(distance.value);
              if (numValue > 0) {
                // Convert to cm (base unit)
                const unit = config.specificUnit || 'metres';
                let valueInCm = numValue;
                if (unit === 'metres') valueInCm = numValue * 100;
                else if (unit === 'km') valueInCm = numValue * 100000;
                else if (unit === 'miles') valueInCm = numValue * 160934.4;
                values![config.id] = valueInCm;
              }
            }
          } else if (config.unitType === 'weight') {
            const weight = valueConfigWeights[config.id];
            if (weight && weight.value) {
              const numValue = parseFloat(weight.value);
              if (numValue > 0) {
                // Convert to kg (base unit)
                const unit = config.specificUnit || 'kg';
                const valueInKg = unit === 'pounds' ? numValue / 2.20462 : numValue;
                values![config.id] = valueInKg;
              }
            }
          } else if (config.unitType === 'height') {
            const height = valueConfigHeights[config.id];
            if (height && height.value) {
              // Convert to cm (base unit)
              const unit = config.specificUnit || 'metric';
              let valueInCm = 0;
              if (unit === 'metric') {
                valueInCm = parseFloat(height.value) || 0;
              } else {
                // Imperial: format is "feet.inches"
                const parts = height.value.split('.');
                const feet = parseFloat(parts[0]) || 0;
                const inches = parseFloat(parts[1]) || 0;
                valueInCm = feet * 30.48 + inches * 2.54;
              }
              if (valueInCm > 0) {
                values![config.id] = valueInCm;
              }
            }
          } else if (config.unitType === 'measurements') {
            const measurement = valueConfigMeasurements[config.id];
            if (measurement) {
              const numValue = parseFloat(measurement);
              if (numValue > 0) {
                // Convert to cm (base unit)
                const unit = config.specificUnit || 'cm';
                let valueInCm = numValue;
                if (unit === 'metres') valueInCm = numValue * 100;
                else if (unit === 'inches') valueInCm = numValue * 2.54;
                else if (unit === 'feet') valueInCm = numValue * 30.48;
                values![config.id] = valueInCm;
              }
            }
          } else {
            const val = valueConfigValues[config.id];
            if (val && val.trim()) {
              if (config.valueType === 'units') {
                values![config.id] = parseFloat(val) || 0;
              } else if (config.valueType === 'rating') {
                // Rating levels are stored as strings, stars/numbers as numbers
                if (config.ratingSubType === 'levels') {
                  values![config.id] = val; // Store level name as string
                } else {
                  values![config.id] = parseFloat(val) || 0; // Store stars/numbers as number
                }
              } else if (config.valueType === 'custom' && config.customValueConfig) {
                // Custom values: store as comma-separated string for multi-select, string for single select
                values![config.id] = val;
              } else {
                values![config.id] = val;
              }
            }
          }
        });
        // Only set values if at least one value was entered
        if (Object.keys(values).length === 0) {
          values = undefined;
        }
      } else if (selectedType?.valueType && selectedType.valueType !== 'none') {
        // Legacy single value support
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
          } else if (unitType === 'volume') {
            // Special handling for volume - convert to ml
            const numValue = parseFloat(volumeValue) || 0;
            if (numValue > 0) {
              value = volumeUnit === 'litres' ? numValue * 1000 : numValue;
              specificUnit = volumeUnit;
            }
          } else if (unitType === 'distance') {
            // Special handling for distance - convert to cm
            const numValue = parseFloat(distanceValue) || 0;
            if (numValue > 0) {
              let valueInCm = numValue;
              if (distanceUnit === 'metres') valueInCm = numValue * 100;
              else if (distanceUnit === 'km') valueInCm = numValue * 100000;
              else if (distanceUnit === 'inches') valueInCm = numValue * 2.54;
              else if (distanceUnit === 'feet') valueInCm = numValue * 30.48;
              else if (distanceUnit === 'miles') valueInCm = numValue * 160934.4;
              value = valueInCm;
              specificUnit = distanceUnit;
            }
          } else if (unitType === 'weight') {
            // Special handling for weight - convert to kg
            const numValue = parseFloat(weightValue) || 0;
            if (numValue > 0) {
              value = weightUnit === 'pounds' ? numValue / 2.20462 : numValue;
              specificUnit = weightUnit;
            }
          } else if (unitType === 'height') {
            // Special handling for height - convert to cm
            let valueInCm = 0;
            if (heightUnit === 'metric') {
              valueInCm = parseFloat(heightValue) || 0;
            } else {
              // Imperial: format is "feet.inches"
              const parts = heightValue.split('.');
              const feet = parseFloat(parts[0]) || 0;
              const inches = parseFloat(parts[1]) || 0;
              valueInCm = feet * 30.48 + inches * 2.54;
            }
            if (valueInCm > 0) {
              value = valueInCm;
              specificUnit = heightUnit;
            }
          } else {
            value = eventValue ? parseFloat(eventValue) : undefined;
            specificUnit = selectedType.specificUnit;
          }
        } else if (selectedType.valueType === 'rating') {
          // Rating is stored as a number (1-5)
          value = eventValue ? parseInt(eventValue) : undefined;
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
          specificUnit,
          values,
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
                specificUnit,
                values,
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
                <Text style={styles.addButtonText}>Event settings</Text>
              </TouchableOpacity>
            </View>
            <ScrollView
              ref={mainScrollViewRef}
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
              {(() => {
                const selectedType = eventTypes.find(t => t.id === selectedTypeId);
                // Check for multi-value configs first
                if (selectedType) {
                  console.log(`Selected event type: "${selectedType.name}", valueConfigs:`, JSON.stringify(selectedType.valueConfigs, null, 2));
                }
                if (selectedType?.valueConfigs && selectedType.valueConfigs.length > 0) {
                  // Render inputs for each value config
                  return (
                    <View style={styles.section}>
                      {selectedType.valueConfigs.map((config, index) => {
                        console.log(`Rendering valueConfig: ${config.label}, valueType: ${config.valueType}, customValueConfig:`, config.customValueConfig);
                        const isLastValue = index === (selectedType.valueConfigs?.length || 0) - 1;
                        
                        // Check if this value config has a value entered
                        const hasValue = (() => {
                          if (config.unitType === 'duration') {
                            const duration = valueConfigDurations[config.id];
                            return duration && (duration.hours || duration.minutes || duration.seconds);
                          } else if (config.unitType === 'volume') {
                            const volume = valueConfigVolumes[config.id];
                            return volume && volume.value && parseFloat(volume.value) > 0;
                          } else if (config.unitType === 'distance') {
                            const distance = valueConfigDistances[config.id];
                            return distance && distance.value && parseFloat(distance.value) > 0;
                          } else if (config.unitType === 'weight') {
                            const weight = valueConfigWeights[config.id];
                            return weight && weight.value && parseFloat(weight.value) > 0;
                          } else if (config.unitType === 'height') {
                            const height = valueConfigHeights[config.id];
                            return height && height.value && parseFloat(height.value) > 0;
                          } else if (config.unitType === 'measurements') {
                            const measurement = valueConfigMeasurements[config.id];
                            return measurement && parseFloat(measurement) > 0;
                          } else if (config.valueType === 'custom') {
                            // For custom values, check if anything is selected
                            const val = valueConfigValues[config.id];
                            return val && val.trim() !== '';
                          } else if (config.valueType === 'rating') {
                            return valueConfigValues[config.id] && valueConfigValues[config.id].trim() !== '';
                          } else {
                            return valueConfigValues[config.id] && valueConfigValues[config.id].trim() !== '';
                          }
                        })();
                        
                        // Check if value has changed from original (for edit mode)
                        const hasChanged = !isRecordMode && (() => {
                          const original = originalValuesRef.current;
                          if (config.unitType === 'duration') {
                            const current = valueConfigDurations[config.id];
                            const orig = original.durations[config.id];
                            if (!current && !orig) return false;
                            if (!current || !orig) return true;
                            return current.hours !== orig.hours || 
                                   current.minutes !== orig.minutes || 
                                   current.seconds !== orig.seconds;
                          } else if (config.unitType === 'volume') {
                            const current = valueConfigVolumes[config.id];
                            const orig = original.volumes[config.id];
                            if (!current && !orig) return false;
                            if (!current || !orig) return true;
                            return current.value !== orig.value || current.unit !== orig.unit;
                          } else if (config.unitType === 'distance') {
                            const current = valueConfigDistances[config.id];
                            const orig = original.distances[config.id];
                            if (!current && !orig) return false;
                            if (!current || !orig) return true;
                            return current.value !== orig.value || current.unit !== orig.unit;
                          } else if (config.unitType === 'weight') {
                            const current = valueConfigWeights[config.id];
                            const orig = original.weights[config.id];
                            if (!current && !orig) return false;
                            if (!current || !orig) return true;
                            return current.value !== orig.value || current.unit !== orig.unit;
                          } else if (config.unitType === 'height') {
                            const current = valueConfigHeights[config.id];
                            const orig = original.heights[config.id];
                            if (!current && !orig) return false;
                            if (!current || !orig) return true;
                            return current.value !== orig.value || current.unit !== orig.unit;
                          } else if (config.unitType === 'measurements') {
                            const current = valueConfigMeasurements[config.id];
                            const orig = original.measurements[config.id];
                            if (!current && !orig) return false;
                            return current !== orig;
                          } else {
                            const current = valueConfigValues[config.id];
                            const orig = original.values[config.id];
                            if (!current && !orig) return false;
                            return current !== orig;
                          }
                        })();
                        
                        const handleDone = () => {
                          if (isRecordMode && mainScrollViewRef.current && hasValue) {
                            setDoneClicked({...doneClicked, [config.id]: true});
                            setTimeout(() => {
                              if (isLastValue) {
                                // Scroll to note input
                                mainScrollViewRef.current?.scrollTo({
                                  y: noteInputPosition.current - 20,
                                  animated: true,
                                });
                              } else {
                                // Scroll to next value config
                                const nextConfig = selectedType.valueConfigs?.[index + 1];
                                if (nextConfig) {
                                  const nextPosition = valueConfigPositions.current[nextConfig.id];
                                  if (nextPosition !== undefined) {
                                    mainScrollViewRef.current?.scrollTo({
                                      y: nextPosition - 20,
                                      animated: true,
                                    });
                                  }
                                }
                              }
                            }, 100);
                          }
                        };
                        
                        return (
                          <View
                            key={config.id}
                            onLayout={(event) => {
                              const {y} = event.nativeEvent.layout;
                              valueConfigPositions.current[config.id] = y;
                            }}
                            style={styles.valueConfigCardWrapper}>
                            <Card padding="md" style={styles.valueConfigCard}>
                              <View style={styles.valueConfigCardHeader}>
                                <Text variant="label" style={styles.unitTypeLabel}>
                                  {config.valueType === 'rating'
                                    ? 'Rating'
                                    : config.valueType === 'units' && config.label.includes('(')
                                    ? config.label.split('(')[0].trim()
                                    : config.label}
                                </Text>
                                {!isRecordMode && hasChanged && (
                                  <TouchableOpacity
                                    onPress={() => {
                                      setDoneClicked({...doneClicked, [config.id]: true});
                                      setTimeout(() => {
                                        if (mainScrollViewRef.current) {
                                          if (isLastValue) {
                                            // Scroll to note input
                                            mainScrollViewRef.current?.scrollTo({
                                              y: noteInputPosition.current - 20,
                                              animated: true,
                                            });
                                          } else {
                                            // Scroll to next value config
                                            const nextConfig = selectedType.valueConfigs?.[index + 1];
                                            if (nextConfig) {
                                              const nextPosition = valueConfigPositions.current[nextConfig.id];
                                              if (nextPosition !== undefined) {
                                                mainScrollViewRef.current?.scrollTo({
                                                  y: nextPosition - 20,
                                                  animated: true,
                                                });
                                              }
                                            }
                                          }
                                        }
                                      }, 100);
                                    }}
                                    activeOpacity={0.7}
                                    style={styles.doneButton}>
                                    <Text 
                                      variant="body" 
                                      bold 
                                      color="primary">
                                      {doneClicked[config.id] ? '✓' : 'Done'}
                                    </Text>
                                  </TouchableOpacity>
                                )}
                                {isRecordMode && (
                                  <TouchableOpacity
                                    onPress={handleDone}
                                    disabled={!hasValue}
                                    style={[
                                      styles.doneButton,
                                      !hasValue && styles.doneButtonDisabled
                                    ]}>
                                    <Text 
                                      variant="body" 
                                      bold 
                                      color={hasValue ? "primary" : "textTertiary"}>
                                      {doneClicked[config.id] ? '✓' : 'Done'}
                                    </Text>
                                  </TouchableOpacity>
                                )}
                              </View>
                              <View style={styles.valueConfigInput}>
                          {config.unitType === 'duration' ? (
                            <DurationPicker
                              hours={valueConfigDurations[config.id]?.hours || ''}
                              minutes={valueConfigDurations[config.id]?.minutes || ''}
                              seconds={valueConfigDurations[config.id]?.seconds || ''}
                              onHoursChange={(h) => setValueConfigDurations({
                                ...valueConfigDurations,
                                [config.id]: {
                                  ...valueConfigDurations[config.id],
                                  hours: h,
                                },
                              })}
                              onMinutesChange={(m) => setValueConfigDurations({
                                ...valueConfigDurations,
                                [config.id]: {
                                  ...valueConfigDurations[config.id],
                                  minutes: m,
                                },
                              })}
                              onSecondsChange={(s) => setValueConfigDurations({
                                ...valueConfigDurations,
                                [config.id]: {
                                  ...valueConfigDurations[config.id],
                                  seconds: s,
                                },
                              })}
                            />
                          ) : config.unitType && config.specificUnit ? (
                            (() => {
                              // Handle all unit types (volume, distance, weight, height, measurements) with a simple picker
                              const unitLabel = getShortUnitLabel(config.unitType, config.specificUnit);
                              
                              // Get current value based on unit type
                              let currentValue = '0';
                              if (config.unitType === 'volume') {
                                currentValue = valueConfigVolumes[config.id]?.value || '0';
                              } else if (config.unitType === 'distance') {
                                currentValue = valueConfigDistances[config.id]?.value || '0';
                              } else if (config.unitType === 'weight') {
                                currentValue = valueConfigWeights[config.id]?.value || '0';
                              } else if (config.unitType === 'height') {
                                currentValue = valueConfigHeights[config.id]?.value || '0';
                              } else if (config.unitType === 'measurements') {
                                currentValue = valueConfigMeasurements[config.id] || '0';
                              }
                              
                              // Determine max value based on unit type
                              let maxValue = 10000;
                              if (config.unitType === 'volume') {
                                maxValue = config.specificUnit === 'litres' ? 100 : 1000;
                              } else if (config.unitType === 'measurements') {
                                maxValue = 10000;
                              } else if (config.unitType === 'distance') {
                                maxValue = config.specificUnit === 'km' || config.specificUnit === 'miles' ? 1000 : 10000;
                              } else if (config.unitType === 'weight') {
                                maxValue = 1000;
                              }
                              
                              const valueArray = Array.from({length: maxValue + 1}, (_, i) => i.toString());
                              
                              const handleValueChange = (v: string) => {
                                if (config.unitType === 'volume') {
                                  setValueConfigVolumes({
                                    ...valueConfigVolumes,
                                    [config.id]: {
                                      value: v,
                                      unit: config.specificUnit as VolumeUnit,
                                    },
                                  });
                                } else if (config.unitType === 'distance') {
                                  setValueConfigDistances({
                                    ...valueConfigDistances,
                                    [config.id]: {
                                      value: v,
                                      unit: config.specificUnit as DistanceUnit,
                                    },
                                  });
                                } else if (config.unitType === 'weight') {
                                  setValueConfigWeights({
                                    ...valueConfigWeights,
                                    [config.id]: {
                                      value: v,
                                      unit: config.specificUnit as WeightUnit,
                                    },
                                  });
                                } else if (config.unitType === 'height') {
                                  setValueConfigHeights({
                                    ...valueConfigHeights,
                                    [config.id]: {
                                      value: v,
                                      unit: config.specificUnit as HeightUnit,
                                    },
                                  });
                                } else if (config.unitType === 'measurements') {
                                  setValueConfigMeasurements({
                                    ...valueConfigMeasurements,
                                    [config.id]: v,
                                  });
                                }
                              };
                              
                              return (
                                <View style={styles.pickerContainer}>
                                  <Picker
                                    selectedValue={currentValue}
                                    onValueChange={handleValueChange}
                                    style={styles.picker}
                                    itemStyle={styles.pickerItem}>
                                    {valueArray.map(v => (
                                      <Picker.Item key={v} label={v} value={v} />
                                    ))}
                                  </Picker>
                                </View>
                              );
                            })()
                          ) : config.valueType === 'rating' ? (
                            (() => {
                              const ratingSubType = config.ratingSubType || 'stars'; // Default to stars for backward compatibility
                              const currentValue = valueConfigValues[config.id] || '';
                              
                              if (ratingSubType === 'stars') {
                                const selectedRating = currentValue ? parseInt(currentValue) : 0;
                                const starScales = getStarScales(`config-${config.id}`);
                                
                                const animateStar = (index: number) => {
                                  Animated.sequence([
                                    Animated.timing(starScales[index], {
                                      toValue: 1.3,
                                      duration: 100,
                                      useNativeDriver: true,
                                    }),
                                    Animated.timing(starScales[index], {
                                      toValue: 1,
                                      duration: 100,
                                      useNativeDriver: true,
                                    }),
                                  ]).start();
                                };
                                
                                return (
                                  <View style={styles.starRatingContainer}>
                                    {[1, 2, 3, 4, 5].map((star, index) => {
                                      const isSelected = star <= selectedRating;
                                      return (
                                        <TouchableOpacity
                                          key={star}
                                          onPress={() => {
                                            setValueConfigValues({
                                              ...valueConfigValues,
                                              [config.id]: star.toString(),
                                            });
                                            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                                            animateStar(index);
                                          }}
                                          activeOpacity={0.7}>
                                          <Animated.Text 
                                            style={[
                                              styles.star,
                                              isSelected ? styles.starFilled : styles.starOutline,
                                              { transform: [{ scale: starScales[index] }] }
                                            ]}>
                                            {isSelected ? '★' : '☆'}
                                          </Animated.Text>
                                        </TouchableOpacity>
                                      );
                                    })}
                                  </View>
                                );
                              } else if (ratingSubType === 'numbers') {
                                return (
                                  <TextInput
                                    style={styles.valueInput}
                                    value={currentValue}
                                    onChangeText={(text) => {
                                      // Only allow numbers 1-10
                                      const num = parseInt(text);
                                      if (text === '' || (num >= 1 && num <= 10)) {
                                        setValueConfigValues({
                                          ...valueConfigValues,
                                          [config.id]: text,
                                        });
                                      }
                                    }}
                                    placeholder="Enter rating (1-10)..."
                                    placeholderTextColor={theme.colors.textTertiary}
                                    keyboardType="numeric"
                                    maxLength={2}
                                    returnKeyType="done"
                                  />
                                );
                              } else if (ratingSubType === 'levels') {
                                const levels = ['Very low', 'Low', 'Medium', 'High', 'Very high'];
                                return (
                                  <View style={styles.ratingSelector}>
                                    {levels.map(level => (
                                      <TouchableOpacity
                                        key={level}
                                        style={[
                                          styles.ratingOption,
                                          currentValue === level && styles.ratingOptionSelected,
                                        ]}
                                        onPress={() => setValueConfigValues({
                                          ...valueConfigValues,
                                          [config.id]: level,
                                        })}>
                                        <Text 
                                          style={[
                                            styles.ratingOptionText,
                                            currentValue === level && styles.ratingOptionTextSelected,
                                          ]}>
                                          {level}
                                        </Text>
                                      </TouchableOpacity>
                                    ))}
                                  </View>
                                );
                              }
                              return null;
                            })()
                          ) : config.valueType === 'custom' ? (
                            (() => {
                              console.log('CUSTOM VALUE CHECK:', {
                                configId: config.id,
                                configLabel: config.label,
                                valueType: config.valueType,
                                hasCustomValueConfig: !!config.customValueConfig,
                                customValueConfig: config.customValueConfig
                              });
                              
                              if (!config.customValueConfig) {
                                console.error('Custom value config is missing for:', config.label);
                                return (
                                  <Text style={{color: theme.colors.error}}>
                                    Error: Custom value configuration missing
                                  </Text>
                                );
                              }
                              
                              console.log('RENDERING CUSTOM VALUE:', {
                                configId: config.id,
                                configLabel: config.label,
                                customConfig: config.customValueConfig,
                                selectionType: config.customValueConfig?.selectionType,
                                optionsCount: config.customValueConfig?.options?.length,
                                currentValue: valueConfigValues[config.id]
                              });
                              const customConfig = config.customValueConfig;
                              const currentValue = valueConfigValues[config.id];
                              const selectionType = customConfig.selectionType;
                              
                              // Handle single/multi select with options
                              if (selectionType === 'single' || selectionType === 'multi') {
                                const selectedValues = selectionType === 'multi' && currentValue
                                  ? (typeof currentValue === 'string' ? currentValue.split(',') : currentValue)
                                  : [];
                                
                                return (
                                  <View style={styles.customValueSelector}>
                                    {customConfig.options?.map(option => {
                                      console.log('Rendering option:', option);
                                      const isSelected = selectionType === 'multi'
                                        ? selectedValues.includes(option.id)
                                        : currentValue === option.id;
                                      
                                      return (
                                        <TouchableOpacity
                                          key={option.id}
                                          style={[
                                            styles.customValueOption,
                                            isSelected && styles.customValueOptionSelected,
                                          ]}
                                          onPress={() => {
                                            if (selectionType === 'multi') {
                                              // Multi-select: toggle option
                                              const newSelected = isSelected
                                                ? selectedValues.filter(id => id !== option.id)
                                                : [...selectedValues, option.id];
                                              setValueConfigValues({
                                                ...valueConfigValues,
                                                [config.id]: newSelected.join(','),
                                              });
                                            } else {
                                              // Single select: set option
                                              setValueConfigValues({
                                                ...valueConfigValues,
                                                [config.id]: option.id,
                                              });
                                            }
                                            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                                          }}>
                                          <Text 
                                            style={[
                                              styles.customValueOptionText,
                                              isSelected && styles.customValueOptionTextSelected,
                                            ]}>
                                            {option.label}
                                          </Text>
                                          {selectionType === 'multi' && isSelected && (
                                            <Text style={styles.customValueCheckmark}>✓</Text>
                                          )}
                                        </TouchableOpacity>
                                      );
                                    })}
                                  </View>
                                );
                              }
                              
                              // Handle number/text input
                              return (
                                <TextInput
                                  style={styles.valueInput}
                                  value={valueConfigValues[config.id] || ''}
                                  onChangeText={(text) => setValueConfigValues({
                                    ...valueConfigValues,
                                    [config.id]: text,
                                  })}
                                  placeholder={`Enter ${config.label.toLowerCase()}...`}
                                  placeholderTextColor={theme.colors.textTertiary}
                                  keyboardType={selectionType === 'number' ? 'numeric' : 'default'}
                                  returnKeyType="done"
                                />
                              );
                            })()
                          ) : (
                            (() => {
                              console.log('FALLBACK TO TEXT INPUT:', {
                                configId: config.id,
                                configLabel: config.label,
                                valueType: config.valueType,
                                unitType: config.unitType,
                                ratingSubType: config.ratingSubType
                              });
                              return (
                                <TextInput
                                  style={styles.valueInput}
                                  value={valueConfigValues[config.id] || ''}
                                  onChangeText={(text) => setValueConfigValues({
                                    ...valueConfigValues,
                                    [config.id]: text,
                                  })}
                                  placeholder={`Enter ${config.label.toLowerCase()}...`}
                                  placeholderTextColor={theme.colors.textTertiary}
                                  keyboardType={config.valueType === 'units' ? 'numeric' : 'default'}
                                  returnKeyType="done"
                                />
                              );
                            })()
                          )}
                              </View>
                            </Card>
                          </View>
                        );
                      })}
                    </View>
                  );
                }
                // Legacy single value support
                if (selectedType?.valueType && selectedType.valueType !== 'none') {
                  return (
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
                          const hasValue = (parseInt(hours) || 0) > 0 || (parseInt(minutes) || 0) > 0 || (parseInt(seconds) || 0) > 0;
                          const handleDone = () => {
                            if (isRecordMode && mainScrollViewRef.current && hasValue) {
                              setDoneClicked({...doneClicked, 'legacy-duration': true});
                              setTimeout(() => {
                                mainScrollViewRef.current?.scrollTo({
                                  y: noteInputPosition.current - 20,
                                  animated: true,
                                });
                              }, 100);
                            }
                          };
                          return (
                            <Card padding="md" style={styles.valueConfigCard}>
                              <View style={styles.valueConfigCardHeader}>
                                <Text variant="label" style={styles.unitTypeLabel}>
                                  Duration
                                </Text>
                                {isRecordMode && (
                                  <TouchableOpacity
                                    onPress={handleDone}
                                    disabled={!hasValue}
                                    style={[
                                      styles.doneButton,
                                      !hasValue && styles.doneButtonDisabled
                                    ]}>
                                    <Text 
                                      variant="body" 
                                      bold 
                                      color={hasValue ? "primary" : "textTertiary"}>
                                      {doneClicked['legacy-duration'] ? '✓' : 'Done'}
                                    </Text>
                                  </TouchableOpacity>
                                )}
                              </View>
                              <DurationPicker
                                hours={hours}
                                minutes={minutes}
                                seconds={seconds}
                                onHoursChange={setHours}
                                onMinutesChange={setMinutes}
                                onSecondsChange={setSeconds}
                              />
                            </Card>
                          );
                        }
                        
                        // Special handling for volume
                        if (configuredUnitType === 'volume') {
                          const hasValue = (parseFloat(volumeValue) || 0) > 0;
                          const handleDone = () => {
                            if (isRecordMode && mainScrollViewRef.current && hasValue) {
                              setDoneClicked({...doneClicked, 'legacy-volume': true});
                              setTimeout(() => {
                                mainScrollViewRef.current?.scrollTo({
                                  y: noteInputPosition.current - 20,
                                  animated: true,
                                });
                              }, 100);
                            }
                          };
                          return (
                            <Card padding="md" style={styles.valueConfigCard}>
                              <View style={styles.valueConfigCardHeader}>
                                <Text variant="label" style={styles.unitTypeLabel}>
                                  Volume
                                </Text>
                                {isRecordMode && (
                                  <TouchableOpacity
                                    onPress={handleDone}
                                    disabled={!hasValue}
                                    style={[
                                      styles.doneButton,
                                      !hasValue && styles.doneButtonDisabled
                                    ]}>
                                    <Text 
                                      variant="body" 
                                      bold 
                                      color={hasValue ? "primary" : "textTertiary"}>
                                      {doneClicked['legacy-volume'] ? '✓' : 'Done'}
                                    </Text>
                                  </TouchableOpacity>
                                )}
                              </View>
                              <VolumePicker
                                value={volumeValue}
                                unit={volumeUnit}
                                onValueChange={setVolumeValue}
                                onUnitChange={setVolumeUnit}
                              />
                            </Card>
                          );
                        }
                        
                        // Special handling for distance
                        if (configuredUnitType === 'distance') {
                          const hasValue = (parseFloat(distanceValue) || 0) > 0;
                          const handleDone = () => {
                            if (isRecordMode && mainScrollViewRef.current && hasValue) {
                              setDoneClicked({...doneClicked, 'legacy-distance': true});
                              setTimeout(() => {
                                mainScrollViewRef.current?.scrollTo({
                                  y: noteInputPosition.current - 20,
                                  animated: true,
                                });
                              }, 100);
                            }
                          };
                          return (
                            <Card padding="md" style={styles.valueConfigCard}>
                              <View style={styles.valueConfigCardHeader}>
                                <Text variant="label" style={styles.unitTypeLabel}>
                                  Distance
                                </Text>
                                {isRecordMode && (
                                  <TouchableOpacity
                                    onPress={handleDone}
                                    disabled={!hasValue}
                                    style={[
                                      styles.doneButton,
                                      !hasValue && styles.doneButtonDisabled
                                    ]}>
                                    <Text 
                                      variant="body" 
                                      bold 
                                      color={hasValue ? "primary" : "textTertiary"}>
                                      {doneClicked['legacy-distance'] ? '✓' : 'Done'}
                                    </Text>
                                  </TouchableOpacity>
                                )}
                              </View>
                              <DistancePicker
                                value={distanceValue}
                                unit={distanceUnit}
                                onValueChange={setDistanceValue}
                                onUnitChange={setDistanceUnit}
                              />
                            </Card>
                          );
                        }
                        
                        // Special handling for weight
                        if (configuredUnitType === 'weight') {
                          const hasValue = (parseFloat(weightValue) || 0) > 0;
                          const handleDone = () => {
                            if (isRecordMode && mainScrollViewRef.current && hasValue) {
                              setDoneClicked({...doneClicked, 'legacy-weight': true});
                              setTimeout(() => {
                                mainScrollViewRef.current?.scrollTo({
                                  y: noteInputPosition.current - 20,
                                  animated: true,
                                });
                              }, 100);
                            }
                          };
                          return (
                            <Card padding="md" style={styles.valueConfigCard}>
                              <View style={styles.valueConfigCardHeader}>
                                <Text variant="label" style={styles.unitTypeLabel}>
                                  Weight
                                </Text>
                                {isRecordMode && (
                                  <TouchableOpacity
                                    onPress={handleDone}
                                    disabled={!hasValue}
                                    style={[
                                      styles.doneButton,
                                      !hasValue && styles.doneButtonDisabled
                                    ]}>
                                    <Text 
                                      variant="body" 
                                      bold 
                                      color={hasValue ? "primary" : "textTertiary"}>
                                      {doneClicked['legacy-weight'] ? '✓' : 'Done'}
                                    </Text>
                                  </TouchableOpacity>
                                )}
                              </View>
                              <WeightPicker
                                value={weightValue}
                                unit={weightUnit}
                                onValueChange={setWeightValue}
                                onUnitChange={setWeightUnit}
                              />
                            </Card>
                          );
                        }
                        
                        // Special handling for height
                        if (configuredUnitType === 'height') {
                          const hasValue = (parseFloat(heightValue) || 0) > 0;
                          const handleDone = () => {
                            if (isRecordMode && mainScrollViewRef.current && hasValue) {
                              setDoneClicked({...doneClicked, 'legacy-height': true});
                              setTimeout(() => {
                                mainScrollViewRef.current?.scrollTo({
                                  y: noteInputPosition.current - 20,
                                  animated: true,
                                });
                              }, 100);
                            }
                          };
                          return (
                            <Card padding="md" style={styles.valueConfigCard}>
                              <View style={styles.valueConfigCardHeader}>
                                <Text variant="label" style={styles.unitTypeLabel}>
                                  Height
                                </Text>
                                {isRecordMode && (
                                  <TouchableOpacity
                                    onPress={handleDone}
                                    disabled={!hasValue}
                                    style={[
                                      styles.doneButton,
                                      !hasValue && styles.doneButtonDisabled
                                    ]}>
                                    <Text 
                                      variant="body" 
                                      bold 
                                      color={hasValue ? "primary" : "textTertiary"}>
                                      {doneClicked['legacy-height'] ? '✓' : 'Done'}
                                    </Text>
                                  </TouchableOpacity>
                                )}
                              </View>
                              <HeightPicker
                                value={heightValue}
                                unit={heightUnit}
                                onValueChange={setHeightValue}
                                onUnitChange={setHeightUnit}
                              />
                            </Card>
                          );
                        }
                        
                        // Other unit types - just show the value input
                        const unitLabel = (configuredUnitType as string).charAt(0).toUpperCase() + (configuredUnitType as string).slice(1);
                        const hasValue = eventValue && eventValue.trim() !== '';
                        const handleDone = () => {
                          if (isRecordMode && mainScrollViewRef.current && hasValue) {
                            setDoneClicked({...doneClicked, 'legacy-other-unit': true});
                            setTimeout(() => {
                              mainScrollViewRef.current?.scrollTo({
                                y: noteInputPosition.current - 20,
                                animated: true,
                              });
                            }, 100);
                          }
                        };
                        
                        return (
                          <Card padding="md" style={styles.valueConfigCard}>
                            <View style={styles.valueConfigCardHeader}>
                              <Text variant="label" style={styles.unitTypeLabel}>
                                {unitLabel}
                              </Text>
                              {isRecordMode && (
                                <TouchableOpacity
                                  onPress={handleDone}
                                  disabled={!hasValue}
                                  style={[
                                    styles.doneButton,
                                    !hasValue && styles.doneButtonDisabled
                                  ]}>
                                  <Text 
                                    variant="body" 
                                    bold 
                                    color={hasValue ? "primary" : "textTertiary"}>
                                    {doneClicked['legacy-other-unit'] ? '✓' : 'Done'}
                                  </Text>
                                </TouchableOpacity>
                              )}
                            </View>
                            <TextInput
                              style={styles.valueInput}
                              value={eventValue}
                              onChangeText={setEventValue}
                              placeholder={`Enter ${unitLabel.toLowerCase()}...`}
                              placeholderTextColor={theme.colors.textTertiary}
                              keyboardType="numeric"
                              returnKeyType="done"
                            />
                          </Card>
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
                      const hasValue = eventValue && eventValue.trim() !== '';
                      const handleDone = () => {
                        if (isRecordMode && mainScrollViewRef.current && hasValue) {
                          setDoneClicked({...doneClicked, 'legacy-selector': true});
                          setTimeout(() => {
                            mainScrollViewRef.current?.scrollTo({
                              y: noteInputPosition.current - 20,
                              animated: true,
                            });
                          }, 100);
                        }
                      };
                      
                      return (
                        <Card padding="md" style={styles.valueConfigCard}>
                          <View style={styles.valueConfigCardHeader}>
                            <Text variant="label" style={styles.unitTypeLabel}>
                              Value
                            </Text>
                            {isRecordMode && (
                              <TouchableOpacity
                                onPress={handleDone}
                                disabled={!hasValue}
                                style={[
                                  styles.doneButton,
                                  !hasValue && styles.doneButtonDisabled
                                ]}>
                                <Text 
                                  variant="body" 
                                  bold 
                                  color={hasValue ? "primary" : "textTertiary"}>
                                  {doneClicked['legacy-selector'] ? '✓' : 'Done'}
                                </Text>
                              </TouchableOpacity>
                            )}
                          </View>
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
                            returnKeyType="done"
                          />
                        </Card>
                      );
                      }
                    }
                    
                    if (valueType === 'rating') {
                      const selectedRating = eventValue ? parseInt(eventValue) : 0;
                      const hasValue = selectedRating > 0;
                      const handleDone = () => {
                        if (isRecordMode && mainScrollViewRef.current && hasValue) {
                          setDoneClicked({...doneClicked, 'legacy-rating': true});
                          setTimeout(() => {
                            mainScrollViewRef.current?.scrollTo({
                              y: noteInputPosition.current - 20,
                              animated: true,
                            });
                          }, 100);
                        }
                      };
                      return (
                        <Card padding="md" style={styles.valueConfigCard}>
                          <View style={styles.valueConfigCardHeader}>
                            <Text variant="label" style={styles.unitTypeLabel}>
                              Rating
                            </Text>
                            {isRecordMode && (
                              <TouchableOpacity
                                onPress={handleDone}
                                disabled={!hasValue}
                                style={[
                                  styles.doneButton,
                                  !hasValue && styles.doneButtonDisabled
                                ]}>
                                <Text 
                                  variant="body" 
                                  bold 
                                  color={hasValue ? "primary" : "textTertiary"}>
                                  {doneClicked['legacy-rating'] ? '✓' : 'Done'}
                                </Text>
                              </TouchableOpacity>
                            )}
                          </View>
                          <View style={styles.starRatingContainer}>
                            {(() => {
                              const starScales = getStarScales('legacy-rating');
                              
                              const animateStar = (index: number) => {
                                Animated.sequence([
                                  Animated.timing(starScales[index], {
                                    toValue: 1.3,
                                    duration: 100,
                                    useNativeDriver: true,
                                  }),
                                  Animated.timing(starScales[index], {
                                    toValue: 1,
                                    duration: 100,
                                    useNativeDriver: true,
                                  }),
                                ]).start();
                              };
                              
                              return (
                                <>
                                  {[1, 2, 3, 4, 5].map((star, index) => {
                                    const isSelected = star <= selectedRating;
                                    return (
                                      <TouchableOpacity
                                        key={star}
                                        onPress={() => {
                                          setEventValue(star.toString());
                                          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                                          animateStar(index);
                                        }}
                                        activeOpacity={0.7}>
                                        <Animated.Text 
                                          style={[
                                            styles.star,
                                            isSelected ? styles.starFilled : styles.starOutline,
                                            { transform: [{ scale: starScales[index] }] }
                                          ]}>
                                          {isSelected ? '★' : '☆'}
                                        </Animated.Text>
                                      </TouchableOpacity>
                                    );
                                  })}
                                </>
                              );
                            })()}
                          </View>
                        </Card>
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
                  );
                }
                return null;
              })()}

              {/* Note Input */}
              <View
                onLayout={(event) => {
                  const {y} = event.nativeEvent.layout;
                  noteInputPosition.current = y;
                }}
                style={styles.section}>
                {isRecordMode && (
                  <Card padding="md" style={styles.noteCard}>
                    <Text variant="label" style={styles.unitTypeLabel}>
                      Note
                    </Text>
                    <TextInput
                      style={styles.noteInput}
                      value={note}
                      onChangeText={setNote}
                      placeholder="Optional note..."
                      placeholderTextColor={theme.colors.textTertiary}
                      multiline
                      numberOfLines={4}
                      returnKeyType="default"
                    />
                  </Card>
                )}
                {!isRecordMode && (
                  <Card padding="md" style={styles.noteCard}>
                    <Text variant="label" style={styles.unitTypeLabel}>
                      Note
                    </Text>
                    <TextInput
                      style={styles.noteInput}
                      value={note}
                      onChangeText={setNote}
                      placeholder="Optional note..."
                      placeholderTextColor={theme.colors.textTertiary}
                      multiline
                      numberOfLines={4}
                      returnKeyType="default"
                    />
                  </Card>
                )}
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
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.lg,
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
    fontSize: theme.typography.fontSize.md,
    color: theme.colors.text,
    backgroundColor: 'transparent',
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
  valueConfigCardWrapper: {
    marginBottom: theme.spacing.sm,
  },
  valueConfigCard: {
    marginBottom: 0,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  valueConfigCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  doneButton: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
  },
  doneButtonDisabled: {
    opacity: 0.5,
  },
  valueConfigInput: {
    marginTop: theme.spacing.xs,
  },
  noteCard: {
    marginBottom: 0,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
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
  valueChangedTick: {
    fontSize: 18,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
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
  starRatingContainer: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.spacing.sm,
    paddingTop: theme.spacing.md,
  },
  star: {
    fontSize: 40,
    lineHeight: 48,
  },
  starFilled: {
    color: theme.colors.primary,
  },
  starOutline: {
    color: theme.colors.primary,
    fontWeight: '300' as const,
  },
  ratingSelector: {
    flexDirection: 'column',
    gap: theme.spacing.sm,
  },
  ratingOption: {
    width: '100%',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    alignItems: 'center',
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
  customValueSelector: {
    flexDirection: 'column',
    gap: theme.spacing.sm,
  },
  customValueOption: {
    width: '100%',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  customValueOptionSelected: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  customValueOptionText: {
    fontSize: theme.typography.fontSize.md,
    color: theme.colors.text,
  },
  customValueOptionTextSelected: {
    color: '#FFFFFF',
    fontWeight: theme.typography.fontWeight.semibold,
  },
  customValueCheckmark: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: theme.typography.fontWeight.bold,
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
});

export default EditEventNoteModal;

