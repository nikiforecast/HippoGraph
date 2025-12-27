import React, {useState, useEffect, useMemo} from 'react';
import {View, StyleSheet, Modal, TouchableOpacity, ScrollView} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {Text, theme, Input} from '../design-system';
import {EventType, DataSelection, ValueConfig, Event, FilterCondition, FilterOperator} from '../types';
import {
  DAY_OF_WEEK_CONFIG_ID,
  TIME_OF_DAY_CONFIG_ID,
  getAllDaysOfWeek,
} from '../constants/specialValueConfigs';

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
  const [showFilterMenu, setShowFilterMenu] = useState(false);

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
      setShowFilterMenu(false);
    }
  }, [visible, dataSelection1, dataSelection2]);

  useEffect(() => {
    // Close menu when showing filters
    if (showingFiltersFor) {
      setShowFilterMenu(false);
    }
  }, [showingFiltersFor]);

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
                <TouchableOpacity onPress={handleModalClose}>
                  <Text style={styles.close}>✕</Text>
                </TouchableOpacity>
              </>
            )}
          </View>

          {showingFiltersFor ? (
            // Filters view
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
                          const isEditing = editingFilter === index;
                          
                          return (
                            <View key={index} style={styles.filterItem}>
                              {isEditing ? (
                                <View style={styles.filterEdit}>
                                  <View style={styles.filterRow}>
                                    <Text variant="label" style={styles.filterLabel}>If</Text>
                                    <TouchableOpacity
                                      style={styles.valueConfigButton}
                                      onPress={() => {
                                        const currentIndex = availableConfigs.findIndex(c => c.id === filter.valueConfigId);
                                        const nextIndex = (currentIndex + 1) % availableConfigs.length;
                                        const nextConfig = availableConfigs[nextIndex];
                                        
                                        const defaultOperator = nextConfig.dataType === 'numeric' ? 'equals' : 'equals';
                                        const defaultValue = nextConfig.dataType === 'numeric' ? 0 : '';
                                        
                                        handleUpdateFilter(index, {
                                          valueConfigId: nextConfig.id,
                                          operator: defaultOperator,
                                          value: defaultValue,
                                        });
                                      }}>
                                      <Text variant="body" style={styles.filterField}>
                                        {selectedConfigInfo?.label || 'Value'}
                                      </Text>
                                      <Ionicons name="chevron-down" size={16} color={theme.colors.text} />
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                      style={styles.operatorButton}
                                      onPress={() => {
                                        const operators = getAvailableOperators(filterDataType);
                                        const currentIndex = operators.indexOf(filter.operator);
                                        const nextIndex = (currentIndex + 1) % operators.length;
                                        handleUpdateFilter(index, { operator: operators[nextIndex] });
                                      }}>
                                      <Text variant="body">{getOperatorLabel(filter.operator)}</Text>
                                      <Ionicons name="chevron-down" size={16} color={theme.colors.text} />
                                    </TouchableOpacity>
                                  </View>
                                  
                                  {filterDataType === 'categorical' ? (
                                    <View style={styles.valueSelector}>
                                      {possibleValues.length > 0 ? (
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
                                      ) : (
                                        <Input
                                          placeholder="Enter value"
                                          value={typeof filter.value === 'string' ? filter.value : ''}
                                          onChangeText={(text) => handleUpdateFilter(index, { value: text })}
                                        />
                                      )}
                                    </View>
                                  ) : (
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
                                  )}
                                  
                                  <View style={styles.filterActions}>
                                    <TouchableOpacity
                                      onPress={() => setEditingFilter(null)}
                                      style={styles.filterActionButton}>
                                      <Text variant="label" color="primary">Done</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                      onPress={() => handleDeleteFilter(index)}
                                      style={styles.filterActionButton}>
                                      <Text variant="label" color="error">Delete</Text>
                                    </TouchableOpacity>
                                  </View>
                                </View>
                              ) : (
                                <View style={styles.filterDisplay}>
                                  <Text variant="body" style={styles.filterDisplayText}>
                                    If {selectedConfigInfo?.label || 'Value'} {getOperatorLabel(filter.operator)}{' '}
                                    {Array.isArray(filter.value) ? filter.value.join(', ') : filter.value}
                                  </Text>
                                  <TouchableOpacity
                                    onPress={() => setEditingFilter(index)}
                                    style={styles.filterEditButton}>
                                    <Ionicons name="pencil" size={16} color={theme.colors.textSecondary} />
                                  </TouchableOpacity>
                                </View>
                              )}
                            </View>
                          );
                        })}
                      </View>
                    );
                  }
                  return null;
                })()}
              </View>
            </ScrollView>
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

              {/* Add filters button */}
              {(dataSelection1 || dataSelection2) && (
                <View style={styles.filtersButtonSection}>
                  <TouchableOpacity
                    style={styles.addFiltersButton}
                    onPress={() => {
                      // If only one selection exists, go directly to its filters
                      if (dataSelection1 && dataSelection1.eventTypeId && !dataSelection2) {
                        setShowingFiltersFor('selection1');
                      } else if (dataSelection2 && dataSelection2.eventTypeId && !dataSelection1) {
                        setShowingFiltersFor('selection2');
                      } else {
                        // Multiple selections - show menu
                        setShowFilterMenu(true);
                      }
                    }}>
                    <Ionicons name="filter" size={20} color={theme.colors.primary} />
                    <Text variant="label" color="primary">Add filters</Text>
                    {(dataSelection1?.filters && dataSelection1.filters.length > 0) || 
                     (dataSelection2?.filters && dataSelection2.filters.length > 0) ? (
                      <Ionicons name="checkmark-circle" size={16} color={theme.colors.primary} />
                    ) : null}
                  </TouchableOpacity>
                  
                  {/* Filter selection menu */}
                  {showFilterMenu && (dataSelection1 || dataSelection2) && (
                    <View style={styles.filterMenu}>
                      {dataSelection1 && dataSelection1.eventTypeId && (
                        <TouchableOpacity
                          style={styles.filterMenuItem}
                          onPress={() => {
                            setShowingFiltersFor('selection1');
                            setShowFilterMenu(false);
                          }}>
                          <Text variant="body">{dataSelection1.label}</Text>
                          {dataSelection1.filters && dataSelection1.filters.length > 0 && (
                            <Text variant="body" color="textSecondary">
                              ({dataSelection1.filters.length} filter{dataSelection1.filters.length !== 1 ? 's' : ''})
                            </Text>
                          )}
                        </TouchableOpacity>
                      )}
                      {dataSelection2 && dataSelection2.eventTypeId && (
                        <TouchableOpacity
                          style={styles.filterMenuItem}
                          onPress={() => {
                            setShowingFiltersFor('selection2');
                            setShowFilterMenu(false);
                          }}>
                          <Text variant="body">{dataSelection2.label}</Text>
                          {dataSelection2.filters && dataSelection2.filters.length > 0 && (
                            <Text variant="body" color="textSecondary">
                              ({dataSelection2.filters.length} filter{dataSelection2.filters.length !== 1 ? 's' : ''})
                            </Text>
                          )}
                        </TouchableOpacity>
                      )}
                    </View>
                  )}
                </View>
              )}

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
  filtersButtonSection: {
    padding: theme.spacing.lg,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    gap: theme.spacing.sm,
    position: 'relative',
  },
  addFiltersButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  filterMenu: {
    marginTop: theme.spacing.sm,
    backgroundColor: theme.colors.surfaceElevated,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    overflow: 'hidden',
  },
  filterMenuItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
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
  filterItem: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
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
});

export default DataSelectionModal;

