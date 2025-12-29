import React, {useState} from 'react';
import {View, StyleSheet, Modal, TouchableOpacity, ScrollView} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {Text, theme, Input} from '../design-system';
import {EventType, DataSelection, FilterCondition, FilterOperator} from '../types';
import {
  DAY_OF_WEEK_CONFIG_ID,
  TIME_OF_DAY_CONFIG_ID,
  getAllDaysOfWeek,
} from '../constants/specialValueConfigs';

interface FilterModalProps {
  visible: boolean;
  eventTypes: EventType[];
  selection: DataSelection;
  selectionNumber: 'selection1' | 'selection2';
  onClose: () => void;
  onFiltersChange: (filters: FilterCondition[] | undefined) => void;
}

const FilterModal: React.FC<FilterModalProps> = ({
  visible,
  eventTypes,
  selection,
  selectionNumber,
  onClose,
  onFiltersChange,
}) => {
  const [editingFilter, setEditingFilter] = useState<number | null>(null);

  if (!selection || !selection.eventTypeId) {
    return null;
  }

  const isNumeric = (valueConfig: any): boolean => {
    return valueConfig.valueType === 'units' || valueConfig.unitType !== undefined;
  };

  const isCategorical = (valueConfig: any): boolean => {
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

  const handleAddFilter = () => {
    const availableConfigs = getFilterableValueConfigs(selection.eventTypeId!);
    if (availableConfigs.length === 0) return;
    
    const defaultConfig = availableConfigs[0];
    const newFilter: FilterCondition = {
      valueConfigId: defaultConfig.id,
      operator: defaultConfig.dataType === 'numeric' ? 'equals' : 'equals',
      value: defaultConfig.dataType === 'numeric' ? 0 : '',
    };
    
    const updatedFilters = [...(selection.filters || []), newFilter];
    onFiltersChange(updatedFilters);
    setEditingFilter(updatedFilters.length - 1);
  };

  const handleUpdateFilter = (index: number, updates: Partial<FilterCondition>) => {
    if (!selection.filters) return;
    
    const updatedFilters = [...selection.filters];
    updatedFilters[index] = { ...updatedFilters[index], ...updates };
    onFiltersChange(updatedFilters);
  };

  const handleDeleteFilter = (index: number) => {
    if (!selection.filters) return;
    
    const updatedFilters = selection.filters.filter((_, i) => i !== index);
    onFiltersChange(updatedFilters.length > 0 ? updatedFilters : undefined);
  };

  const filters = selection.filters || [];
  const availableConfigs = getFilterableValueConfigs(selection.eventTypeId!);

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
          onPress={onClose}
        />
        <View style={styles.container}>
          <View style={styles.header}>
            <Text variant="subheading">Filters for {selection.label}</Text>
            <TouchableOpacity onPress={onClose}>
              <Text style={styles.close}>✕</Text>
            </TouchableOpacity>
          </View>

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
              
              {filters.length > 0 && (
                <View style={styles.filtersList}>
                  {filters.map((filter, index) => {
                    const selectedConfigInfo = availableConfigs.find(c => c.id === filter.valueConfigId);
                    const filterDataType = selectedConfigInfo?.dataType || 'categorical';
                    const possibleValues = getAllPossibleValues(selection.eventTypeId!, filter.valueConfigId);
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
              )}
            </View>
          </ScrollView>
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
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: theme.spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  close: {
    fontSize: 24,
    color: theme.colors.text,
    lineHeight: 24,
  },
  content: {
    flex: 1,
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

export default FilterModal;

