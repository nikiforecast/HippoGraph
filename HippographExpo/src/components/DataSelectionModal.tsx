import React, {useState, useEffect} from 'react';
import {View, StyleSheet, Modal, TouchableOpacity, ScrollView} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {Text, theme} from '../design-system';
import {EventType, DataSelection, ValueConfig} from '../types';

interface DataSelectionModalProps {
  visible: boolean;
  eventTypes: EventType[];
  dataSelection1?: DataSelection;
  dataSelection2?: DataSelection;
  onClose: () => void;
  onSelectionsChange: (selection1?: DataSelection, selection2?: DataSelection) => void;
}

const DataSelectionModal: React.FC<DataSelectionModalProps> = ({
  visible,
  eventTypes,
  dataSelection1,
  dataSelection2,
  onClose,
  onSelectionsChange,
}) => {
  const [expandedEventTypeId, setExpandedEventTypeId] = useState<string | null>(null);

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

  const handleSelection = (eventType: EventType, valueConfig?: ValueConfig) => {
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
      // Child value config selected
      dataType = isNumeric(valueConfig) ? 'numeric' : 'categorical';
      label = `${eventType.name} - ${valueConfig.label}`;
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
              Select 2 data sources to compare
            </Text>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={handleClearAll}>
              <Text variant="label" color="primary">Clear all</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.list}>
            {eventTypes.map(type => {
              const hasValueConfigs = type.valueConfigs && type.valueConfigs.length > 0;
              const isExpanded = expandedEventTypeId === type.id;
              const parentSelectionNumber = getSelectionNumber(type.id);
              
              return (
                <View key={type.id}>
                  {/* Event type header - expandable if it has value configs */}
                  <View style={styles.item}>
                    <TouchableOpacity
                      style={styles.itemLeft}
                      onPress={() => {
                        // Select parent event type (categorical)
                        handleSelection(type);
                      }}>
                      <View
                        style={[
                          styles.checkbox,
                          {borderColor: type.color},
                          parentSelectionNumber && {
                            backgroundColor: type.color,
                            borderColor: type.color,
                          },
                        ]}>
                        {parentSelectionNumber && (
                          <Text style={styles.selectionNumber}>{parentSelectionNumber}</Text>
                        )}
                      </View>
                      {type.icon && (
                        <Text style={styles.emoji}>{type.icon}</Text>
                      )}
                      <View style={styles.typeInfo}>
                        <Text variant="body">{type.name}</Text>
                        <Text style={styles.dataTypeLabel}>Categorical</Text>
                      </View>
                    </TouchableOpacity>
                    {hasValueConfigs && (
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
                    )}
                  </View>

                  {/* Value configs - shown when expanded */}
                  {isExpanded && hasValueConfigs && type.valueConfigs!.map(config => {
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
                              configSelectionNumber && {
                                backgroundColor: type.color,
                                borderColor: type.color,
                              },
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
                </View>
              );
            })}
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
});

export default DataSelectionModal;

