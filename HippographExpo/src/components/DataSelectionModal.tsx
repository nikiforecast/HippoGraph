import React, {useState, useEffect, useMemo} from 'react';
import {View, StyleSheet, Modal, TouchableOpacity, ScrollView} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {Text, theme} from '../design-system';
import {EventType, DataSelection, ValueConfig, Event} from '../types';
import {
  DAY_OF_WEEK_CONFIG_ID,
  TIME_OF_DAY_CONFIG_ID,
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
    <Modal transparent animationType="fade" visible={visible}>
      <View style={styles.overlay}>
        <TouchableOpacity
          style={styles.backdrop}
          activeOpacity={1}
          onPress={onClose}
        />
        <View style={styles.container}>
          <View style={styles.header}>
            <Text variant="subheading">Select data to display</Text>
            <TouchableOpacity onPress={onClose}>
              <Text style={styles.close}>✕</Text>
            </TouchableOpacity>
          </View>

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

          <ScrollView style={styles.list}>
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
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.lg,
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
    borderRadius: theme.borderRadius.xl,
    width: '100%',
    maxWidth: 400,
    maxHeight: '80%',
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: theme.spacing.lg,
  },
  close: {
    fontSize: 24,
    color: theme.colors.text,
    lineHeight: 24,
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
    maxHeight: 400,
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
    paddingLeft: theme.spacing.xl + theme.spacing.md,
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
});

export default DataSelectionModal;

