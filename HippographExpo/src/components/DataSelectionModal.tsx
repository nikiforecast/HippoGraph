import React, {useState, useEffect, useMemo, useRef} from 'react';
import {View, StyleSheet, Modal, TouchableOpacity, ScrollView, Animated, TextInput} from 'react-native';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import Swipeable from 'react-native-gesture-handler/Swipeable';
import {Ionicons} from '@expo/vector-icons';
import {Text, theme, Input} from '../design-system';
import {EventType, DataSelection, ValueConfig, Event, FilterCondition, FilterOperator} from '../types';
import {
  DAY_OF_WEEK_CONFIG_ID,
  TIME_OF_DAY_CONFIG_ID,
  getAllDaysOfWeek,
} from '../constants/specialValueConfigs';
import {DurationInput} from './ValueInputs/DurationInput';
import {UnitValueInput} from './ValueInputs/UnitValueInput';
import {RatingValueInput} from './ValueInputs/RatingValueInput';
import {CustomValueInput} from './ValueInputs/CustomValueInput';
import {TrafficLightsInput} from './ValueInputs/TrafficLightsInput';
import {DistanceInput} from './ValueInputs/DistanceInput';
import {Card} from '../design-system';
import {getShortUnitLabel} from '../constants/unitConstants';

interface DataSelectionModalProps {
  visible: boolean;
  eventTypes: EventType[];
  events?: Event[];
  dataSelection1?: DataSelection;
  dataSelection2?: DataSelection;
  onClose: () => void;
  onSelectionsChange: (selection1?: DataSelection, selection2?: DataSelection) => void;
}

const DataSelectionModal: React.FC<DataSelectionModalProps> = ({
  visible,
  eventTypes,
  events,
  dataSelection1,
  dataSelection2,
  onClose,
  onSelectionsChange,
}) => {
  const [expandedEventTypeId, setExpandedEventTypeId] = useState<string | null>(null);
  const [showingFiltersFor, setShowingFiltersFor] = useState<'selection1' | 'selection2' | null>(null);
  const [editingFilter, setEditingFilter] = useState<number | null>(null);
  const [showValueConfigPicker, setShowValueConfigPicker] = useState<number | null>(null);
  const [showOperatorPicker, setShowOperatorPicker] = useState<number | null>(null);
  
  // Ref to track pace input state (must be at component level, not inside map)
  const paceInputStateRef = useRef<{[key: number]: {value: string; isEditing: boolean}}>({});

  // Filter event types to only show those that have events logged
  const filteredEventTypes = useMemo(() => {
    // If events prop is not provided (undefined or null), show all types (for backward compatibility)
    if (events === undefined || events === null) {
      return eventTypes;
    }
    
    // Events prop is provided - filter to only show event types that have logged events
    if (!Array.isArray(events)) {
      return [];
    }
    
    // If events array is empty, return empty array (no event types to show)
    if (events.length === 0) {
      return [];
    }
    
    // Get unique event type IDs that have events
    const eventTypeIdsWithEvents = new Set(events.map(event => event.typeId));
    
    // Filter to only show event types that have at least one event
    const filtered = eventTypes.filter(type => eventTypeIdsWithEvents.has(type.id));
    
    return filtered;
  }, [eventTypes, events]);

  // Check if we should show empty state (events prop provided but no events logged)
  const showEmptyState = useMemo(() => {
    const hasEventsProp = events !== undefined && events !== null;
    const eventsIsEmpty = Array.isArray(events) && events.length === 0;
    return hasEventsProp && (eventsIsEmpty || filteredEventTypes.length === 0);
  }, [events, filteredEventTypes.length]);

  useEffect(() => {
    // Auto-expand event type when modal opens if a selection exists
    if (visible && (dataSelection1 || dataSelection2)) {
      const firstSelection = dataSelection1 || dataSelection2;
      if (firstSelection?.eventTypeId) {
        setExpandedEventTypeId(firstSelection.eventTypeId);
      }
    } else if (!visible) {
      setExpandedEventTypeId(null);
      setShowingFiltersFor(null);
      setEditingFilter(null);
    }
  }, [visible, dataSelection1, dataSelection2]);

  const isNumeric = (valueConfig: ValueConfig): boolean => {
    return valueConfig.valueType === 'units' || valueConfig.unitType !== undefined;
  };

  const isCategorical = (valueConfig: ValueConfig): boolean => {
    return valueConfig.valueType === 'rating' || 
           valueConfig.valueType === 'traffic_lights' || 
           (valueConfig.valueType === 'custom' && 
            (valueConfig.customValueConfig?.selectionType === 'single' || 
             valueConfig.customValueConfig?.selectionType === 'multi'));
  };

  // Helper function to get all possible values for a value config (for filters)
  const getAllPossibleValues = (eventTypeId: string, valueConfigId: string): string[] => {
    if (valueConfigId === DAY_OF_WEEK_CONFIG_ID) {
      return getAllDaysOfWeek();
    }
    
    const eventType = eventTypes.find(t => t.id === eventTypeId);
    if (!eventType) return [];
    
    const valueConfig = eventType.valueConfigs?.find(c => c.id === valueConfigId);
    if (!valueConfig) return [];
    
    if (valueConfig.valueType === 'rating') {
      if (valueConfig.ratingSubType === 'stars') {
        return ['1', '2', '3', '4', '5'];
      } else if (valueConfig.ratingSubType === 'numbers') {
        return ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'];
      } else if (valueConfig.ratingSubType === 'levels') {
        return ['very_low', 'low', 'medium', 'high', 'very_high'];
      }
    } else if (valueConfig.valueType === 'traffic_lights') {
      return ['red', 'amber', 'green'];
    } else if (valueConfig.valueType === 'custom' && valueConfig.customValueConfig?.options) {
      return valueConfig.customValueConfig.options.map(opt => opt.label);
    }
    
    return [];
  };

  // Helper to get the actual ValueConfig object for a filter
  const getValueConfigForFilter = (eventTypeId: string, valueConfigId: string): ValueConfig | null => {
    if (valueConfigId === DAY_OF_WEEK_CONFIG_ID || valueConfigId === TIME_OF_DAY_CONFIG_ID) {
      // Special configs don't have actual ValueConfig objects
      return null;
    }
    
    const eventType = eventTypes.find(t => t.id === eventTypeId);
    if (!eventType) return null;
    
    return eventType.valueConfigs?.find(c => c.id === valueConfigId) || null;
  };

  // Helper to get all filterable value configs for an event type (including special configs)
  const getFilterableValueConfigs = (eventTypeId: string): Array<{id: string; label: string; dataType: 'numeric' | 'categorical'}> => {
    const eventType = eventTypes.find(t => t.id === eventTypeId);
    if (!eventType) return [];
    
    const configs: Array<{id: string; label: string; dataType: 'numeric' | 'categorical'}> = [];
    
    // Add special configs
    configs.push({id: DAY_OF_WEEK_CONFIG_ID, label: 'Day of week', dataType: 'categorical'});
    configs.push({id: TIME_OF_DAY_CONFIG_ID, label: 'Time of day', dataType: 'numeric'});
    
    // Add regular value configs
    if (eventType.valueConfigs) {
      eventType.valueConfigs.forEach(config => {
        const configDataType = isNumeric(config) ? 'numeric' : (isCategorical(config) ? 'categorical' : null);
        if (configDataType) {
          configs.push({id: config.id, label: config.label, dataType: configDataType});
        }
      });
    }
    
    return configs;
  };

  // Get available operators for a data type
  const getAvailableOperators = (dataType: 'numeric' | 'categorical'): FilterOperator[] => {
    if (dataType === 'numeric') {
      return ['equals', 'not_equals', 'greater_than', 'less_than', 'greater_than_or_equal', 'less_than_or_equal'];
    } else {
      return ['equals', 'not_equals', 'in', 'not_in'];
    }
  };

  const getOperatorLabel = (operator: FilterOperator): string => {
    const labels: Record<FilterOperator, string> = {
      'equals': 'equals',
      'not_equals': 'does not equal',
      'greater_than': 'greater than',
      'less_than': 'less than',
      'greater_than_or_equal': 'greater than or equal',
      'less_than_or_equal': 'less than or equal',
      'in': 'is one of',
      'not_in': 'is not one of',
    };
    return labels[operator];
  };

  const handleFiltersChange = (selection: 'selection1' | 'selection2', filters: FilterCondition[] | undefined) => {
    const currentSelection = selection === 'selection1' ? dataSelection1 : dataSelection2;
    if (!currentSelection) return;
    
    const updatedSelection = {
      ...currentSelection,
      filters,
    };
    
    if (selection === 'selection1') {
      onSelectionsChange(updatedSelection, dataSelection2);
    } else {
      onSelectionsChange(dataSelection1, updatedSelection);
    }
  };

  const handleAddFilter = () => {
    const currentSelection = showingFiltersFor === 'selection1' ? dataSelection1 : dataSelection2;
    if (!currentSelection || !currentSelection.eventTypeId) return;
    
    const availableConfigs = getFilterableValueConfigs(currentSelection.eventTypeId);
    if (availableConfigs.length === 0) return;
    
    const defaultConfig = availableConfigs[0];
    const newFilter: FilterCondition = {
      valueConfigId: defaultConfig.id,
      operator: defaultConfig.dataType === 'numeric' ? 'equals' : 'equals',
      value: defaultConfig.dataType === 'numeric' ? 0 : '',
    };
    
    const updatedFilters = [...(currentSelection.filters || []), newFilter];
    handleFiltersChange(showingFiltersFor!, updatedFilters);
    setEditingFilter(updatedFilters.length - 1);
  };

  const handleUpdateFilter = (index: number, updates: Partial<FilterCondition>) => {
    const currentSelection = showingFiltersFor === 'selection1' ? dataSelection1 : dataSelection2;
    if (!currentSelection || !currentSelection.filters) return;
    
    const updatedFilters = [...currentSelection.filters];
    updatedFilters[index] = { ...updatedFilters[index], ...updates };
    handleFiltersChange(showingFiltersFor!, updatedFilters);
  };

  const handleDeleteFilter = (index: number) => {
    const currentSelection = showingFiltersFor === 'selection1' ? dataSelection1 : dataSelection2;
    if (!currentSelection || !currentSelection.filters) return;
    
    const updatedFilters = currentSelection.filters.filter((_, i) => i !== index);
    handleFiltersChange(showingFiltersFor!, updatedFilters.length > 0 ? updatedFilters : undefined);
  };

  const renderRightActions = (
    progress: Animated.AnimatedInterpolation<number>,
    dragX: Animated.AnimatedInterpolation<number>,
    filterIndex: number,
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
          onPress={() => handleDeleteFilter(filterIndex)}>
          <Text style={styles.deleteButtonText}>Delete</Text>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  // Handle modal close - if we're showing filters, go back to data selection first
  const handleModalClose = () => {
    if (showingFiltersFor) {
      setShowingFiltersFor(null);
      setEditingFilter(null);
    } else {
      onClose();
    }
  };

  const getSelectionNumber = (eventTypeId?: string, valueConfigId?: string): number | null => {
    // Check if this matches selection 1
    if (dataSelection1) {
      if (valueConfigId) {
        // Comparing value config
        if (dataSelection1.eventTypeId === eventTypeId && dataSelection1.valueConfigId === valueConfigId) {
          return 1;
        }
      } else {
        // Comparing event type (parent)
        if (dataSelection1.eventTypeId === eventTypeId && !dataSelection1.valueConfigId) {
          return 1;
        }
      }
    }
    
    // Check if this matches selection 2
    if (dataSelection2) {
      if (valueConfigId) {
        // Comparing value config
        if (dataSelection2.eventTypeId === eventTypeId && dataSelection2.valueConfigId === valueConfigId) {
          return 2;
        }
      } else {
        // Comparing event type (parent)
        if (dataSelection2.eventTypeId === eventTypeId && !dataSelection2.valueConfigId) {
          return 2;
        }
      }
    }
    
    return null;
  };

  const handleSelection = (eventType: EventType, valueConfig?: ValueConfig | {id: string; label: string; isNumeric: boolean}) => {
    const eventTypeId = eventType.id;
    const valueConfigId = valueConfig?.id;
    
    // Check if this is already selected
    const selectionNumber = getSelectionNumber(eventTypeId, valueConfigId);
    
    if (selectionNumber === 1) {
      // Deselect selection 1
      onSelectionsChange(undefined, dataSelection2);
      return;
    }
    
    if (selectionNumber === 2) {
      // Deselect selection 2
      onSelectionsChange(dataSelection1, undefined);
      return;
    }
    
    // Determine data type
    let dataType: 'numeric' | 'categorical';
    let label: string;
    
    if (valueConfig) {
      // Check if it's a special config (has isNumeric property) or regular config
      if ('isNumeric' in valueConfig) {
        // Special config
        dataType = valueConfig.isNumeric ? 'numeric' : 'categorical';
        label = `${eventType.name} - ${valueConfig.label}`;
      } else {
        // Regular value config selected
        dataType = isNumeric(valueConfig) ? 'numeric' : 'categorical';
        label = `${eventType.name} - ${valueConfig.label}`;
      }
    } else {
      // Parent event type selected (categorical)
      dataType = 'categorical';
      label = eventType.name;
    }
    
    const newSelection: DataSelection = {
      eventTypeId,
      valueConfigId,
      label,
      dataType,
    };
    
    // Add to first available slot
    if (!dataSelection1) {
      onSelectionsChange(newSelection, dataSelection2);
    } else if (!dataSelection2) {
      // Second selection - auto close after setting
      onSelectionsChange(dataSelection1, newSelection);
      setTimeout(() => {
        onClose();
      }, 200); // Small delay so user can see the selection
    } else {
      // Both slots full - shouldn't happen, but replace selection 1
      onSelectionsChange(newSelection, dataSelection2);
    }
  };

  const handleClearAll = () => {
    onSelectionsChange(undefined, undefined);
  };

  return (
    <Modal
      transparent
      animationType="slide"
      visible={visible}
      onRequestClose={onClose}
      statusBarTranslucent
      presentationStyle="overFullScreen"
      hardwareAccelerated>
      <View style={styles.overlay}>
        <TouchableOpacity
          style={styles.backdrop}
          activeOpacity={1}
          onPress={handleModalClose}
        />
        <View style={styles.container}>
          <View style={styles.header}>
            {showingFiltersFor ? (
              <>
                <TouchableOpacity
                  onPress={() => {
                    setShowingFiltersFor(null);
                    setEditingFilter(null);
                  }}
                  style={styles.backButton}>
                  <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
                </TouchableOpacity>
                <Text variant="subheading" style={styles.headerTitle}>
                  Filters for {showingFiltersFor === 'selection1' ? dataSelection1?.label : dataSelection2?.label}
                </Text>
                <View style={styles.headerSpacer} />
              </>
            ) : (
              <>
                <Text variant="subheading">Select data to display</Text>
                <View style={styles.headerRight}>
                  {(dataSelection1 || dataSelection2) && (
                    <TouchableOpacity
                      onPress={() => {
                        // Go to filters for the first available selection
                        if (dataSelection1 && dataSelection1.eventTypeId) {
                          setShowingFiltersFor('selection1');
                        } else if (dataSelection2 && dataSelection2.eventTypeId) {
                          setShowingFiltersFor('selection2');
                        }
                      }}
                      style={styles.filterHeaderButton}>
                      <Ionicons 
                        name="funnel" 
                        size={24} 
                        color={(dataSelection1?.filters && dataSelection1.filters.length > 0) || 
                               (dataSelection2?.filters && dataSelection2.filters.length > 0) 
                               ? theme.colors.primary 
                               : theme.colors.textSecondary} 
                      />
                      {((dataSelection1?.filters && dataSelection1.filters.length > 0) || 
                        (dataSelection2?.filters && dataSelection2.filters.length > 0)) && (
                        <View style={styles.filterBadge}>
                          <Text style={styles.filterBadgeText}>
                            {(dataSelection1?.filters?.length || 0) + (dataSelection2?.filters?.length || 0)}
                          </Text>
                        </View>
                      )}
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity onPress={handleModalClose}>
                    <Text style={styles.close}>✕</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>

          {showingFiltersFor ? (
            // Filters view
            <>
            <GestureHandlerRootView style={styles.content}>
              <ScrollView style={styles.content}>
                <View style={styles.filtersSection}>
                <View style={styles.filtersHeader}>
                  <Text variant="body" color="textSecondary">
                    Add conditions to filter events
                  </Text>
                  <TouchableOpacity
                    onPress={handleAddFilter}
                    style={styles.addFilterButton}>
                    <Ionicons name="add" size={20} color={theme.colors.primary} />
                    <Text variant="label" color="primary">Add filter</Text>
                  </TouchableOpacity>
                </View>
                
                {(() => {
                  const currentSelection = showingFiltersFor === 'selection1' ? dataSelection1 : dataSelection2;
                  const filters = currentSelection?.filters || [];
                  const availableConfigs = currentSelection ? getFilterableValueConfigs(currentSelection.eventTypeId!) : [];
                  
                  if (filters.length > 0) {
                    return (
                      <View style={styles.filtersList}>
                        {filters.map((filter, index) => {
                          const selectedConfigInfo = availableConfigs.find(c => c.id === filter.valueConfigId);
                          const filterDataType = selectedConfigInfo?.dataType || 'categorical';
                          const possibleValues = currentSelection ? getAllPossibleValues(currentSelection.eventTypeId!, filter.valueConfigId) : [];
                          const valueConfig = currentSelection ? getValueConfigForFilter(currentSelection.eventTypeId!, filter.valueConfigId) : null;
                          const isEditing = editingFilter === index;
                          const isSpecialConfig = filter.valueConfigId === DAY_OF_WEEK_CONFIG_ID || filter.valueConfigId === TIME_OF_DAY_CONFIG_ID;
                          
                          // Helper to format filter value for display in summary
                          const formatFilterValueForDisplay = (value: string | number | string[]): string => {
                            // Handle pace (speed) values - format as mm:ss
                            if (valueConfig && valueConfig.unitType === 'speed') {
                              if (typeof value === 'number') {
                                const minutes = value;
                                if (isNaN(minutes) || minutes <= 0) return '0';
                                const wholeMinutes = Math.floor(minutes);
                                const seconds = Math.round((minutes % 1) * 60);
                                return `${wholeMinutes}:${seconds.toString().padStart(2, '0')}`;
                              }
                            }
                            
                            // Handle arrays (for multi-select operators)
                            if (Array.isArray(value)) {
                              return value.join(', ');
                            }
                            
                            // Default: return as string
                            return String(value);
                          };
                          
                          // Helper to get label like ValueConfigCard does
                          const getFilterLabel = () => {
                            if (!valueConfig) return selectedConfigInfo?.label || 'Value';
                            if (valueConfig.valueType === 'rating') {
                              return 'Rating';
                            } else if (valueConfig.valueType === 'units' && valueConfig.unitType === 'distance' && valueConfig.specificUnit) {
                              let displayUnit: string;
                              if (valueConfig.specificUnit === 'km') {
                                displayUnit = 'km';
                              } else if (valueConfig.specificUnit === 'miles') {
                                displayUnit = 'mi';
                              } else if (valueConfig.specificUnit === 'metres') {
                                displayUnit = 'm';
                              } else {
                                try {
                                  displayUnit = getShortUnitLabel('distance', valueConfig.specificUnit);
                                } catch {
                                  displayUnit = valueConfig.specificUnit;
                                }
                              }
                              return `Distance (${displayUnit})`;
                            } else if (valueConfig.valueType === 'units' && valueConfig.label.includes('(')) {
                              return valueConfig.label.split('(')[0].trim();
                            }
                            return valueConfig.label;
                          };

                          const filterContent = isEditing ? (
                            <View style={styles.filterCardWrapper}>
                              <Card padding="md" style={styles.filterCard}>
                                {/* Filter logic controls at the top */}
                                <View style={styles.filterLogicRow}>
                                  <Text variant="label" style={styles.filterLabel}>If</Text>
                                  <TouchableOpacity
                                    style={styles.valueConfigButton}
                                    onPress={() => setShowValueConfigPicker(index)}>
                                    <Text variant="body" style={styles.filterField}>
                                      {selectedConfigInfo?.label || 'Value'}
                                    </Text>
                                    <Ionicons name="chevron-down" size={16} color={theme.colors.text} />
                                  </TouchableOpacity>
                                  <TouchableOpacity
                                    style={styles.operatorButton}
                                    onPress={() => setShowOperatorPicker(index)}>
                                    <Text variant="body">{getOperatorLabel(filter.operator)}</Text>
                                    <Ionicons name="chevron-down" size={16} color={theme.colors.text} />
                                  </TouchableOpacity>
                                </View>
                                
                                {/* Value Input - Use ValueConfigCard for regular configs, custom for special */}
                                <View style={styles.filterValueConfigInput}>
                                {(() => {
                                  // Special configs (Day of week, Time of day)
                                  if (isSpecialConfig) {
                                    if (filter.valueConfigId === DAY_OF_WEEK_CONFIG_ID) {
                                      return (
                                        <View style={styles.valueSelector}>
                                          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                                            <View style={styles.valueOptions}>
                                              {possibleValues.map(val => {
                                                const isSelected = Array.isArray(filter.value)
                                                  ? filter.value.includes(val)
                                                  : filter.value === val;
                                                return (
                                                  <TouchableOpacity
                                                    key={val}
                                                    style={[
                                                      styles.valueOption,
                                                      isSelected && styles.valueOptionSelected,
                                                    ]}
                                                    onPress={() => {
                                                      if (filter.operator === 'in' || filter.operator === 'not_in') {
                                                        const currentValues = Array.isArray(filter.value) ? filter.value : [];
                                                        const newValues = isSelected
                                                          ? currentValues.filter(v => v !== val)
                                                          : [...currentValues, val];
                                                        handleUpdateFilter(index, { value: newValues });
                                                      } else {
                                                        handleUpdateFilter(index, { value: val });
                                                      }
                                                    }}>
                                                    <Text
                                                      variant="body"
                                                      style={[
                                                        styles.valueOptionText,
                                                        isSelected && styles.valueOptionTextSelected,
                                                      ]}>
                                                      {val}
                                                    </Text>
                                                  </TouchableOpacity>
                                                );
                                              })}
                                            </View>
                                          </ScrollView>
                                        </View>
                                      );
                                    } else if (filter.valueConfigId === TIME_OF_DAY_CONFIG_ID) {
                                      return (
                                        <Input
                                          placeholder="Enter number"
                                          keyboardType="numeric"
                                          value={typeof filter.value === 'number' ? filter.value.toString() : ''}
                                          onChangeText={(text) => {
                                            const num = parseFloat(text);
                                            if (!isNaN(num)) {
                                              handleUpdateFilter(index, { value: num });
                                            }
                                          }}
                                        />
                                      );
                                    }
                                  }
                                  
                                  // Regular value configs - render inputs directly (same as ValueConfigCard but without the card wrapper)
                                  if (valueConfig) {
                                    // Pace (speed) - special handling for mm:ss format input
                                    if (valueConfig.unitType === 'speed') {
                                      // Convert decimal minutes to mm:ss format for display
                                      const formatPaceValue = (value: string | number | string[]): string => {
                                        if (typeof value === 'number') {
                                          const minutes = value;
                                          if (isNaN(minutes) || minutes <= 0) return '';
                                          const wholeMinutes = Math.floor(minutes);
                                          const seconds = Math.round((minutes % 1) * 60);
                                          return `${wholeMinutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
                                        }
                                        if (typeof value === 'string' && value.includes(':')) {
                                          return value; // Already in mm:ss format
                                        }
                                        return '';
                                      };
                                      
                                      // Parse mm:ss format or numeric input to decimal minutes
                                      const parsePaceValue = (timeStr: string): number => {
                                        if (timeStr.includes(':')) {
                                          const parts = timeStr.split(':');
                                          if (parts.length === 2) {
                                            const minutes = parseInt(parts[0]) || 0;
                                            const seconds = parseInt(parts[1]) || 0;
                                            return minutes + seconds / 60;
                                          }
                                        }
                                        // Handle numeric input like "0445" -> 04:45
                                        if (/^\d+$/.test(timeStr)) {
                                          if (timeStr.length === 4) {
                                            const minutes = parseInt(timeStr.slice(0, 2)) || 0;
                                            const seconds = parseInt(timeStr.slice(2, 4)) || 0;
                                            return minutes + seconds / 60;
                                          } else if (timeStr.length === 3) {
                                            const minutes = parseInt(timeStr.slice(0, 1)) || 0;
                                            const seconds = parseInt(timeStr.slice(1, 3)) || 0;
                                            return minutes + seconds / 60;
                                          } else if (timeStr.length <= 2) {
                                            // Just minutes
                                            return parseInt(timeStr) || 0;
                                          }
                                        }
                                        return 0;
                                      };
                                      
                                      const paceUnitSuffix = valueConfig.specificUnit === 'min_per_mile' ? '/mile' : '/km';
                                      
                                      // Track local input state per filter index (ref is declared at component level)
                                      const currentState = paceInputStateRef.current[index] || {value: formatPaceValue(filter.value), isEditing: false};
                                      
                                      return (
                                        <View style={styles.paceInputContainer}>
                                          <View style={styles.paceInputWrapper}>
                                            <TextInput
                                              style={styles.paceInput}
                                              value={currentState.isEditing ? currentState.value : formatPaceValue(filter.value)}
                                              onChangeText={(text: string) => {
                                                // Remove all non-numeric characters except colon
                                                let cleaned = text.replace(/[^0-9:]/g, '');
                                                
                                                // Store raw input while editing
                                                paceInputStateRef.current[index] = {value: cleaned, isEditing: true};
                                                
                                                // Parse and store as decimal minutes
                                                if (cleaned.includes(':')) {
                                                  const parts = cleaned.split(':');
                                                  if (parts.length === 2) {
                                                    const minutes = parseInt(parts[0]) || 0;
                                                    const seconds = parseInt(parts[1]) || 0;
                                                    const decimalMinutes = minutes + seconds / 60;
                                                    handleUpdateFilter(index, { value: decimalMinutes });
                                                  }
                                                } else if (cleaned.length >= 4) {
                                                  // Auto-format when 4 digits entered: "0445" -> 04:45
                                                  const minutes = parseInt(cleaned.slice(0, 2)) || 0;
                                                  const seconds = parseInt(cleaned.slice(2, 4)) || 0;
                                                  const formatted = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
                                                  paceInputStateRef.current[index] = {value: formatted, isEditing: true};
                                                  const decimalMinutes = minutes + seconds / 60;
                                                  handleUpdateFilter(index, { value: decimalMinutes });
                                                } else if (cleaned.length > 0) {
                                                  // Partial input - parse as best we can
                                                  const decimalMinutes = parsePaceValue(cleaned);
                                                  handleUpdateFilter(index, { value: decimalMinutes });
                                                } else {
                                                  handleUpdateFilter(index, { value: 0 });
                                                }
                                              }}
                                              onFocus={() => {
                                                paceInputStateRef.current[index] = {value: formatPaceValue(filter.value), isEditing: true};
                                              }}
                                              onBlur={() => {
                                                // Format on blur and stop editing
                                                const formatted = formatPaceValue(filter.value);
                                                paceInputStateRef.current[index] = {value: formatted, isEditing: false};
                                              }}
                                              placeholder="00:00"
                                              placeholderTextColor={theme.colors.textTertiary}
                                              keyboardType="numeric"
                                              selectTextOnFocus={true}
                                            />
                                            {(currentState.isEditing ? currentState.value : formatPaceValue(filter.value)) && (
                                              <Text style={styles.paceUnitSuffix}>{paceUnitSuffix}</Text>
                                            )}
                                            {!(currentState.isEditing ? currentState.value : formatPaceValue(filter.value)) && (
                                              <Text style={styles.paceUnitSuffixPlaceholder}>{paceUnitSuffix}</Text>
                                            )}
                                          </View>
                                        </View>
                                      );
                                    }
                                    
                                    // Duration - use keyboard-based DurationInput
                                    if (valueConfig.unitType === 'duration') {
                                      const parseDuration = (value: string | number | string[]): {hours: string; minutes: string; seconds: string} => {
                                        if (typeof value === 'string') {
                                          const parts = value.split(':');
                                          return {
                                            hours: parts[0] || '0',
                                            minutes: parts[1] || '0',
                                            seconds: parts[2] || '0',
                                          };
                                        }
                                        return {hours: '0', minutes: '0', seconds: '0'};
                                      };
                                      
                                      const durationValue = typeof filter.value === 'string' ? parseDuration(filter.value) : {hours: '0', minutes: '0', seconds: '0'};
                                      
                                      return (
                                        <DurationInput
                                          hours={durationValue.hours}
                                          minutes={durationValue.minutes}
                                          seconds={durationValue.seconds}
                                          onHoursChange={(h) => {
                                            const newValue = `${h}:${durationValue.minutes}:${durationValue.seconds}`;
                                            handleUpdateFilter(index, { value: newValue });
                                          }}
                                          onMinutesChange={(m) => {
                                            const newValue = `${durationValue.hours}:${m}:${durationValue.seconds}`;
                                            handleUpdateFilter(index, { value: newValue });
                                          }}
                                          onSecondsChange={(s) => {
                                            const newValue = `${durationValue.hours}:${durationValue.minutes}:${s}`;
                                            handleUpdateFilter(index, { value: newValue });
                                          }}
                                          specificUnit={valueConfig.specificUnit as 'hours' | 'minutes' | 'seconds'}
                                        />
                                      );
                                    }
                                    
                                    // Units - use keyboard-based input (isRecordMode=true uses DistanceInput)
                                    if (valueConfig.unitType && valueConfig.specificUnit) {
                                      const unitValue = typeof filter.value === 'number' 
                                        ? filter.value.toString() 
                                        : (Array.isArray(filter.value) ? filter.value[0] || '0' : (filter.value || '0'));
                                      
                                      // Determine if decimals are allowed and how many decimal places
                                      const allowDecimals = valueConfig.unitType === 'distance' || 
                                                            valueConfig.unitType === 'weight' || 
                                                            valueConfig.unitType === 'measurements';
                                      const decimalPlaces = valueConfig.unitType === 'distance' ? 2 : 2;
                                      const placeholder = allowDecimals ? '0.00' : '0';
                                      const unitSuffix = getShortUnitLabel(valueConfig.unitType, valueConfig.specificUnit);
                                      
                                      return (
                                        <UnitValueInput
                                          config={valueConfig}
                                          unitType={valueConfig.unitType}
                                          specificUnit={valueConfig.specificUnit}
                                          currentValue={unitValue === '0' ? '' : unitValue}
                                          onValueChange={(value) => {
                                            const num = parseFloat(value);
                                            handleUpdateFilter(index, { value: isNaN(num) ? 0 : num });
                                          }}
                                          isRecordMode={true}
                                          allowDecimals={allowDecimals}
                                          decimalPlaces={decimalPlaces}
                                          placeholder={placeholder}
                                          unitSuffix={unitSuffix}
                                        />
                                      );
                                    }
                                    
                                    // Rating
                                    if (valueConfig.valueType === 'rating') {
                                      const ratingValue = typeof filter.value === 'number' 
                                        ? filter.value.toString() 
                                        : (Array.isArray(filter.value) ? filter.value[0] || '' : (filter.value || ''));
                                      return (
                                        <RatingValueInput
                                          config={valueConfig}
                                          ratingSubType={valueConfig.ratingSubType || 'stars'}
                                          currentValue={ratingValue}
                                          onValueChange={(value) => {
                                            const num = parseInt(value);
                                            handleUpdateFilter(index, { value: isNaN(num) ? value : num });
                                          }}
                                        />
                                      );
                                    }
                                    
                                    // Traffic lights
                                    if (valueConfig.valueType === 'traffic_lights') {
                                      const trafficLightValue = typeof filter.value === 'string' 
                                        ? filter.value 
                                        : (Array.isArray(filter.value) ? filter.value[0] || '' : '');
                                      return (
                                        <TrafficLightsInput
                                          value={trafficLightValue}
                                          onChange={(value) => handleUpdateFilter(index, { value })}
                                        />
                                      );
                                    }
                                    
                                    // Custom values
                                    if (valueConfig.valueType === 'custom' && valueConfig.customValueConfig) {
                                      const selectionType = valueConfig.customValueConfig.selectionType;
                                      
                                      // Use DistanceInput for number type
                                      if (selectionType === 'number') {
                                        const customNumberValue = typeof filter.value === 'string' 
                                          ? filter.value 
                                          : (typeof filter.value === 'number'
                                              ? filter.value.toString()
                                              : (Array.isArray(filter.value) ? filter.value[0] || '' : ''));
                                        return (
                                          <DistanceInput
                                            value={customNumberValue}
                                            onChange={(value) => {
                                              const num = parseFloat(value);
                                              handleUpdateFilter(index, { value: isNaN(num) ? 0 : num });
                                            }}
                                            placeholder="0"
                                            allowDecimals={true}
                                            decimalPlaces={2}
                                          />
                                        );
                                      }
                                      
                                      return (
                                        <CustomValueInput
                                          config={valueConfig}
                                          customConfig={valueConfig.customValueConfig}
                                          currentValue={typeof filter.value === 'string' ? filter.value : (Array.isArray(filter.value) ? filter.value.join(',') : '')}
                                          onValueChange={(value) => {
                                            // For multi-select operators, keep as array; otherwise as string
                                            if (filter.operator === 'in' || filter.operator === 'not_in') {
                                              const values = value.split(',').filter(v => v.trim());
                                              handleUpdateFilter(index, { value: values });
                                            } else {
                                              handleUpdateFilter(index, { value });
                                            }
                                          }}
                                        />
                                      );
                                    }
                                  }
                                  
                                  // Fallback to simple input
                                  return (
                                    <Input
                                      placeholder="Enter value"
                                      value={typeof filter.value === 'string' ? filter.value : ''}
                                      onChangeText={(text) => handleUpdateFilter(index, { value: text })}
                                    />
                                  );
                                  })()}
                                </View>
                                
                                <View style={styles.filterActions}>
                                  <TouchableOpacity
                                    onPress={() => setEditingFilter(null)}
                                    style={styles.filterActionButton}>
                                    <Text variant="label" color="primary">Done</Text>
                                  </TouchableOpacity>
                                </View>
                              </Card>
                            </View>
                          ) : (
                            <TouchableOpacity
                              style={styles.filterItem}
                              activeOpacity={0.7}
                              onPress={() => setEditingFilter(index)}>
                              <View style={styles.filterDisplay}>
                                <Text variant="body" style={styles.filterDisplayText}>
                                  If {selectedConfigInfo?.label || 'Value'} {getOperatorLabel(filter.operator)}{' '}
                                  {formatFilterValueForDisplay(filter.value)}
                                </Text>
                              </View>
                            </TouchableOpacity>
                          );

                          // Only wrap in Swipeable when not editing
                          if (isEditing) {
                            return <View key={index}>{filterContent}</View>;
                          }

                          return (
                            <Swipeable
                              key={index}
                              renderRightActions={(progress, dragX) =>
                                renderRightActions(progress, dragX, index)
                              }
                              overshootRight={false}
                              friction={1.5}
                              rightThreshold={40}>
                              {filterContent}
                            </Swipeable>
                          );
                        })}
                      </View>
                    );
                  }
                  return null;
                })()}
                </View>
              </ScrollView>
            </GestureHandlerRootView>

            {/* Value Config Picker Modal */}
            {showValueConfigPicker !== null && (() => {
              const filterIndex = showValueConfigPicker;
              const currentSelection = showingFiltersFor === 'selection1' ? dataSelection1 : dataSelection2;
              const filter = currentSelection?.filters?.[filterIndex];
              const availableConfigs = currentSelection ? getFilterableValueConfigs(currentSelection.eventTypeId!) : [];
              
              return (
                <Modal
                  transparent
                  visible={showValueConfigPicker !== null}
                  animationType="slide"
                  onRequestClose={() => setShowValueConfigPicker(null)}>
                  <View style={styles.pickerModalOverlay}>
                    <TouchableOpacity
                      style={styles.pickerModalBackdrop}
                      activeOpacity={1}
                      onPress={() => setShowValueConfigPicker(null)}
                    />
                    <View style={styles.pickerModalContainer}>
                      <View style={styles.pickerModalHeader}>
                        <Text variant="subheading">Select value</Text>
                        <TouchableOpacity onPress={() => setShowValueConfigPicker(null)}>
                          <Text style={styles.close}>✕</Text>
                        </TouchableOpacity>
                      </View>
                      <ScrollView style={styles.pickerModalList}>
                        {availableConfigs.map(config => {
                          const isSelected = filter?.valueConfigId === config.id;
                          return (
                            <TouchableOpacity
                              key={config.id}
                              style={[
                                styles.pickerModalItem,
                                isSelected && styles.pickerModalItemSelected,
                              ]}
                              onPress={() => {
                                const defaultOperator = config.dataType === 'numeric' ? 'equals' : 'equals';
                                const defaultValue = config.dataType === 'numeric' ? 0 : '';
                                handleUpdateFilter(filterIndex, {
                                  valueConfigId: config.id,
                                  operator: defaultOperator,
                                  value: defaultValue,
                                });
                                setShowValueConfigPicker(null);
                              }}>
                              <Text variant="body" style={isSelected ? styles.pickerModalItemTextSelected : undefined}>
                                {config.label}
                              </Text>
                              {isSelected && (
                                <Ionicons name="checkmark" size={20} color={theme.colors.primary} />
                              )}
                            </TouchableOpacity>
                          );
                        })}
                      </ScrollView>
                    </View>
                  </View>
                </Modal>
              );
            })()}

            {/* Operator Picker Modal */}
            {showOperatorPicker !== null && (() => {
              const filterIndex = showOperatorPicker;
              const currentSelection = showingFiltersFor === 'selection1' ? dataSelection1 : dataSelection2;
              const filter = currentSelection?.filters?.[filterIndex];
              const selectedConfigInfo = currentSelection && filter
                ? getFilterableValueConfigs(currentSelection.eventTypeId!).find(c => c.id === filter.valueConfigId)
                : null;
              const filterDataType = selectedConfigInfo?.dataType || 'categorical';
              const operators = getAvailableOperators(filterDataType);
              
              return (
                <Modal
                  transparent
                  visible={showOperatorPicker !== null}
                  animationType="slide"
                  onRequestClose={() => setShowOperatorPicker(null)}>
                  <View style={styles.pickerModalOverlay}>
                    <TouchableOpacity
                      style={styles.pickerModalBackdrop}
                      activeOpacity={1}
                      onPress={() => setShowOperatorPicker(null)}
                    />
                    <View style={styles.pickerModalContainer}>
                      <View style={styles.pickerModalHeader}>
                        <Text variant="subheading">Select operator</Text>
                        <TouchableOpacity onPress={() => setShowOperatorPicker(null)}>
                          <Text style={styles.close}>✕</Text>
                        </TouchableOpacity>
                      </View>
                      <ScrollView style={styles.pickerModalList}>
                        {operators.map(operator => {
                          const isSelected = filter?.operator === operator;
                          return (
                            <TouchableOpacity
                              key={operator}
                              style={[
                                styles.pickerModalItem,
                                isSelected && styles.pickerModalItemSelected,
                              ]}
                              onPress={() => {
                                handleUpdateFilter(filterIndex, { operator });
                                setShowOperatorPicker(null);
                              }}>
                              <Text variant="body" style={isSelected ? styles.pickerModalItemTextSelected : undefined}>
                                {getOperatorLabel(operator)}
                              </Text>
                              {isSelected && (
                                <Ionicons name="checkmark" size={20} color={theme.colors.primary} />
                              )}
                            </TouchableOpacity>
                          );
                        })}
                      </ScrollView>
                    </View>
                  </View>
                </Modal>
              );
            })()}
            </>
                          ) : (
                            // Data selection view
                            <>
                              <View style={styles.actions}>
                                <Text variant="label" color="textSecondary">
                                  Select up to 2 data sources
                                </Text>
                                <TouchableOpacity
                                  style={styles.actionButton}
                                  onPress={handleClearAll}>
                                  <Text variant="label" color="primary">Clear all</Text>
                                </TouchableOpacity>
                              </View>

                              <ScrollView style={styles.list} nestedScrollEnabled={true}>
            {(() => {
              // Explicit check: if events prop provided and filtered list is empty, show empty state
              const hasEventsProp = events !== undefined && events !== null;
              const shouldShowEmpty = showEmptyState || (hasEventsProp && filteredEventTypes.length === 0);
              
              if (shouldShowEmpty) {
                return (
                  <View style={styles.emptyState}>
                    <Text variant="body" color="textSecondary" style={styles.emptyStateText}>
                      No events recorded yet
                    </Text>
                    <Text variant="body" color="textSecondary" style={styles.emptyStateSubtext}>
                      Record some events to filter them here
                    </Text>
                  </View>
                );
              }
              
              // Event types - filtered to only show those with events
              return filteredEventTypes.map(type => {
              const hasValueConfigs = type.valueConfigs && type.valueConfigs.length > 0;
              const isExpanded = expandedEventTypeId === type.id;
              const parentSelectionNumber = getSelectionNumber(type.id); // Check for event summary selection (no valueConfigId)
              
              return (
                <View key={type.id}>
                  {/* Event type header - only expands/collapses, no selection */}
                  <View style={styles.item}>
                    <TouchableOpacity
                      style={styles.itemLeft}
                      onPress={() => {
                        // Toggle expand/collapse
                        setExpandedEventTypeId(isExpanded ? null : type.id);
                      }}>
                      {type.icon && (
                        <Text style={styles.emoji}>{type.icon}</Text>
                      )}
                      <View style={styles.typeInfo}>
                        <Text variant="body">{type.name}</Text>
                      </View>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => {
                        setExpandedEventTypeId(isExpanded ? null : type.id);
                      }}
                      style={styles.expandButton}>
                      <Ionicons 
                        name={isExpanded ? "chevron-up" : "chevron-down"} 
                        size={20} 
                        color={theme.colors.textSecondary} 
                      />
                    </TouchableOpacity>
                  </View>

                  {/* Value configs - shown when expanded */}
                  {isExpanded && (
                    <>
                      {/* Special value configs - always available for all event types */}
                      <TouchableOpacity
                        style={styles.valueConfigItem}
                        onPress={() => {
                          handleSelection(type, {
                            id: DAY_OF_WEEK_CONFIG_ID,
                            label: 'Day of week',
                            isNumeric: false,
                          });
                        }}>
                        <View style={styles.itemLeft}>
                          <View
                            style={[
                              styles.checkbox,
                              {borderColor: type.color},
                              getSelectionNumber(type.id, DAY_OF_WEEK_CONFIG_ID) !== undefined && getSelectionNumber(type.id, DAY_OF_WEEK_CONFIG_ID) !== null ? {
                                backgroundColor: type.color,
                                borderColor: type.color,
                              } : null,
                            ]}>
                            {getSelectionNumber(type.id, DAY_OF_WEEK_CONFIG_ID) && (
                              <Text style={styles.selectionNumber}>{getSelectionNumber(type.id, DAY_OF_WEEK_CONFIG_ID)}</Text>
                            )}
                          </View>
                          <View style={styles.configInfo}>
                            <Text variant="body">Day of week</Text>
                            <Text style={styles.dataTypeLabel}>Categorical</Text>
                          </View>
                        </View>
                        <Ionicons 
                          name="list" 
                          size={16} 
                          color={theme.colors.textSecondary} 
                        />
                      </TouchableOpacity>
                      
                      <TouchableOpacity
                        style={styles.valueConfigItem}
                        onPress={() => {
                          handleSelection(type, {
                            id: TIME_OF_DAY_CONFIG_ID,
                            label: 'Time of day',
                            isNumeric: true,
                          });
                        }}>
                        <View style={styles.itemLeft}>
                          <View
                            style={[
                              styles.checkbox,
                              {borderColor: type.color},
                              getSelectionNumber(type.id, TIME_OF_DAY_CONFIG_ID) !== undefined && getSelectionNumber(type.id, TIME_OF_DAY_CONFIG_ID) !== null ? {
                                backgroundColor: type.color,
                                borderColor: type.color,
                              } : null,
                            ]}>
                            {getSelectionNumber(type.id, TIME_OF_DAY_CONFIG_ID) && (
                              <Text style={styles.selectionNumber}>{getSelectionNumber(type.id, TIME_OF_DAY_CONFIG_ID)}</Text>
                            )}
                          </View>
                          <View style={styles.configInfo}>
                            <Text variant="body">Time of day</Text>
                            <Text style={styles.dataTypeLabel}>Numeric</Text>
                          </View>
                        </View>
                        <Ionicons 
                          name="stats-chart" 
                          size={16} 
                          color={theme.colors.textSecondary} 
                        />
                      </TouchableOpacity>
                      
                      {/* Other value configs */}
                      {hasValueConfigs && type.valueConfigs!.map(config => {
                    const configSelectionNumber = getSelectionNumber(type.id, config.id);
                    const configIsNumeric = isNumeric(config);
                    const configIsCategorical = isCategorical(config);
                    
                    // Only show numeric or categorical configs
                    if (!configIsNumeric && !configIsCategorical) {
                      return null;
                    }
                    
                    return (
                      <TouchableOpacity
                        key={config.id}
                        style={styles.valueConfigItem}
                        onPress={() => {
                          handleSelection(type, config);
                        }}>
                        <View style={styles.itemLeft}>
                          <View
                            style={[
                              styles.checkbox,
                              {borderColor: type.color},
                              configSelectionNumber !== undefined && configSelectionNumber !== null ? {
                                backgroundColor: type.color,
                                borderColor: type.color,
                              } : null,
                            ]}>
                            {configSelectionNumber && (
                              <Text style={styles.selectionNumber}>{configSelectionNumber}</Text>
                            )}
                          </View>
                          <View style={styles.configInfo}>
                            <Text variant="body">{config.label}</Text>
                            <Text style={styles.dataTypeLabel}>
                              {configIsNumeric ? 'Numeric' : 'Categorical'}
                            </Text>
                          </View>
                        </View>
                        {configIsNumeric && (
                          <Ionicons 
                            name="stats-chart" 
                            size={16} 
                            color={theme.colors.textSecondary} 
                          />
                        )}
                        {configIsCategorical && (
                          <Ionicons 
                            name="list" 
                            size={16} 
                            color={theme.colors.textSecondary} 
                          />
                        )}
                      </TouchableOpacity>
                    );
                  })}
                    </>
                  )}
                </View>
              );
            });
            })()}
              </ScrollView>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  container: {
    backgroundColor: theme.colors.surfaceElevated,
    borderTopLeftRadius: theme.borderRadius.xl,
    borderTopRightRadius: theme.borderRadius.xl,
    width: '100%',
    maxHeight: '90%',
    overflow: 'hidden',
    flex: 1,
    flexDirection: 'column',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: theme.spacing.lg,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  filterHeaderButton: {
    position: 'relative',
    padding: theme.spacing.xs,
  },
  filterBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: theme.colors.primary,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
    borderWidth: 2,
    borderColor: '#1a237e', // Dark blue border
  },
  filterBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: theme.typography.fontWeight.bold,
    textAlign: 'center',
    lineHeight: 12,
  },
  backButton: {
    padding: theme.spacing.xs,
    marginRight: theme.spacing.sm,
  },
  headerTitle: {
    flex: 1,
  },
  headerSpacer: {
    width: 40,
  },
  close: {
    fontSize: 24,
    color: theme.colors.text,
    lineHeight: 24,
  },
  content: {
    flex: 1,
    minHeight: 0,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  actionButton: {
    paddingVertical: theme.spacing.xs,
  },
  list: {
    flex: 1,
    minHeight: 0,
    paddingHorizontal: theme.spacing.lg,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  itemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  checkbox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    marginRight: theme.spacing.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  selectionNumber: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  emoji: {
    fontSize: 20,
    marginRight: theme.spacing.sm,
  },
  typeInfo: {
    flex: 1,
  },
  configInfo: {
    flex: 1,
  },
  dataTypeLabel: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: 2,
  },
  expandButton: {
    padding: theme.spacing.xs,
  },
  valueConfigItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: theme.spacing.md,
    paddingRight: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  emptyState: {
    padding: theme.spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyStateText: {
    textAlign: 'center',
    marginBottom: theme.spacing.sm,
  },
  emptyStateSubtext: {
    textAlign: 'center',
    fontSize: 14,
  },
  filtersSection: {
    padding: theme.spacing.lg,
  },
  filtersHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  addFilterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  filtersList: {
    gap: theme.spacing.sm,
  },
  filterCardWrapper: {
    marginBottom: theme.spacing.sm,
  },
  filterCard: {
    marginBottom: 0,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  filterLogicRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    flexWrap: 'wrap',
    marginBottom: theme.spacing.sm,
  },
  filterValueConfigHeader: {
    marginBottom: theme.spacing.sm,
  },
  filterValueConfigLabel: {
    fontWeight: theme.typography.fontWeight.medium,
  },
  filterValueConfigInput: {
    // Same as valueConfigInput in ValueConfigCard
  },
  paceInputContainer: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  paceInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  paceInput: {
    fontSize: 48,
    fontWeight: '400',
    color: theme.colors.text,
    textAlign: 'center',
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    minHeight: 60,
    flex: 1,
  },
  paceUnitSuffix: {
    fontSize: 24,
    fontWeight: '400',
    color: theme.colors.textSecondary,
    marginLeft: theme.spacing.xs,
  },
  paceUnitSuffixPlaceholder: {
    fontSize: 24,
    fontWeight: '400',
    color: theme.colors.textTertiary,
    marginLeft: theme.spacing.xs,
  },
  filterItem: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.md,
  },
  filterEdit: {
    gap: theme.spacing.sm,
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    flexWrap: 'wrap',
  },
  filterLabel: {
    fontWeight: theme.typography.fontWeight.medium,
  },
  filterField: {
    fontWeight: theme.typography.fontWeight.medium,
    color: theme.colors.primary,
  },
  valueConfigButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    backgroundColor: theme.colors.surfaceElevated,
    borderRadius: theme.borderRadius.sm,
  },
  operatorButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    backgroundColor: theme.colors.surfaceElevated,
    borderRadius: theme.borderRadius.sm,
  },
  valueSelector: {
    marginTop: theme.spacing.xs,
  },
  valueOptions: {
    flexDirection: 'row',
    gap: theme.spacing.xs,
    paddingVertical: theme.spacing.xs,
  },
  valueOption: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.borderRadius.sm,
    backgroundColor: theme.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  valueOptionSelected: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  valueOptionText: {
    color: theme.colors.text,
  },
  valueOptionTextSelected: {
    color: '#FFFFFF',
    fontWeight: theme.typography.fontWeight.semibold,
  },
  filterActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: theme.spacing.md,
    marginTop: theme.spacing.sm,
  },
  filterActionButton: {
    paddingVertical: theme.spacing.xs,
  },
  filterDisplay: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  filterDisplayText: {
    flex: 1,
  },
  filterEditButton: {
    padding: theme.spacing.xs,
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
  pickerModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  pickerModalBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  pickerModalContainer: {
    backgroundColor: theme.colors.surfaceElevated,
    borderTopLeftRadius: theme.borderRadius.xl,
    borderTopRightRadius: theme.borderRadius.xl,
    maxHeight: '80%',
  },
  pickerModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: theme.spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  pickerModalList: {
    maxHeight: 400,
  },
  pickerModalItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  pickerModalItemSelected: {
    backgroundColor: theme.colors.surface,
  },
  pickerModalItemTextSelected: {
    color: theme.colors.primary,
    fontWeight: theme.typography.fontWeight.semibold,
  },
});

export default DataSelectionModal;

