import React, {useState, useEffect} from 'react';
import {View, StyleSheet, Modal, TouchableOpacity, ScrollView} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {Text, Button, theme} from '../design-system';
import {EventType} from '../types';

interface EventTypeFilterModalProps {
  visible: boolean;
  eventTypes: EventType[];
  selectedEventTypeIds: string[];
  onClose: () => void;
  onSelectionChange: (selectedIds: string[]) => void;
  showUnitValueSelection?: boolean;
  selectedUnitValue?: {eventTypeId: string; valueConfigId: string} | undefined;
  onUnitValueChange?: (unitValue: {eventTypeId: string; valueConfigId: string} | undefined) => void;
}

const EventTypeFilterModal: React.FC<EventTypeFilterModalProps> = ({
  visible,
  eventTypes,
  selectedEventTypeIds,
  onClose,
  onSelectionChange,
  showUnitValueSelection = false,
  selectedUnitValue,
  onUnitValueChange,
}) => {
  const [expandedEventTypeId, setExpandedEventTypeId] = useState<string | null>(null);

  useEffect(() => {
    // Auto-expand event type when modal opens if unit value is selected
    if (visible && selectedUnitValue) {
      setExpandedEventTypeId(selectedUnitValue.eventTypeId);
    } else if (!visible) {
      setExpandedEventTypeId(null);
    }
  }, [visible, selectedUnitValue]);

  const toggleEventTypeVisibility = (typeId: string) => {
    if (selectedEventTypeIds.includes(typeId)) {
      onSelectionChange(selectedEventTypeIds.filter(id => id !== typeId));
    } else {
      onSelectionChange([...selectedEventTypeIds, typeId]);
    }
  };

  const selectAllEventTypes = () => {
    onSelectionChange(eventTypes.map(type => type.id));
  };

  const deselectAllEventTypes = () => {
    onSelectionChange([]);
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
            <Text variant="subheading">Filter event types</Text>
            <TouchableOpacity onPress={onClose}>
              <Text style={styles.close}>✕</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.actions}>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={selectAllEventTypes}>
              <Text variant="label" color="primary">Select All</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={deselectAllEventTypes}>
              <Text variant="label" color="textSecondary">Deselect All</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.list}>
            {/* Event types - expandable with unit values */}
            {eventTypes.map(type => {
              const hasUnitConfigs = showUnitValueSelection && type.valueConfigs && type.valueConfigs.some(config => config.valueType === 'units' || config.unitType);
              const isExpanded = expandedEventTypeId === type.id;
              
              return (
                <View key={type.id}>
                  {/* Event type header - expandable if it has unit configs */}
                  <View style={styles.item}>
                    <TouchableOpacity
                      style={styles.itemLeft}
                      onPress={() => {
                        // Toggle event type visibility
                        toggleEventTypeVisibility(type.id);
                      }}>
                      <View
                        style={[
                          styles.checkbox,
                          {borderColor: type.color},
                          selectedEventTypeIds.includes(type.id) && {
                            backgroundColor: type.color,
                            borderColor: type.color,
                          },
                        ]}>
                        {selectedEventTypeIds.includes(type.id) && (
                          <Text style={styles.checkmark}>✓</Text>
                        )}
                      </View>
                      {type.icon && (
                        <Text style={styles.emoji}>{type.icon}</Text>
                      )}
                      <Text variant="body">{type.name}</Text>
                    </TouchableOpacity>
                    {hasUnitConfigs && (
                      <TouchableOpacity
                        onPress={() => {
                          // Expand/collapse unit values
                          setExpandedEventTypeId(isExpanded ? null : type.id);
                        }}>
                        <Ionicons 
                          name={isExpanded ? "chevron-up" : "chevron-down"} 
                          size={20} 
                          color={theme.colors.textSecondary} 
                        />
                      </TouchableOpacity>
                    )}
                  </View>

                  {/* Unit value configs - shown when expanded */}
                  {showUnitValueSelection && isExpanded && hasUnitConfigs && type.valueConfigs!
                    .filter(config => config.valueType === 'units' || config.unitType)
                    .map(config => {
                      const isConfigSelected = selectedUnitValue?.eventTypeId === type.id &&
                        selectedUnitValue?.valueConfigId === config.id;
                      
                      return (
                        <TouchableOpacity
                          key={config.id}
                          style={styles.unitValueItem}
                          onPress={() => {
                            if (!onUnitValueChange) return;
                            // Toggle selection - if already selected, deselect; otherwise select
                            if (isConfigSelected) {
                              onUnitValueChange(undefined);
                            } else {
                              onUnitValueChange({
                                eventTypeId: type.id,
                                valueConfigId: config.id,
                              });
                            }
                          }}>
                          <View style={styles.itemLeft}>
                            <View
                              style={[
                                styles.checkbox,
                                {borderColor: type.color},
                                isConfigSelected && {
                                  backgroundColor: type.color,
                                  borderColor: type.color,
                                },
                              ]}>
                              {isConfigSelected && (
                                <Text style={styles.checkmark}>✓</Text>
                              )}
                            </View>
                            <Text variant="body">{config.label}</Text>
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                </View>
              );
            })}
          </ScrollView>

          <View style={styles.footer}>
            <Button
              title="Done"
              onPress={onClose}
              variant="primary"
              size="medium"
            />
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
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  close: {
    fontSize: 24,
    color: theme.colors.text,
    lineHeight: 24,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  actionButton: {
    paddingVertical: theme.spacing.sm,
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
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    marginRight: theme.spacing.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkmark: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  emoji: {
    fontSize: 20,
    marginRight: theme.spacing.sm,
  },
  unitValueItem: {
    paddingLeft: theme.spacing.xl,
    paddingVertical: theme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  footer: {
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.md,
  },
});

export default EventTypeFilterModal;

