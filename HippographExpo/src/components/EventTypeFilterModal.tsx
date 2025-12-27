import React, {useState, useEffect, useMemo} from 'react';
import {View, StyleSheet, Modal, TouchableOpacity, ScrollView} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {Text, Button, theme} from '../design-system';
import {EventType, Event} from '../types';

interface EventTypeFilterModalProps {
  visible: boolean;
  eventTypes: EventType[];
  selectedEventTypeIds: string[];
  onClose: () => void;
  onSelectionChange: (selectedIds: string[]) => void;
  events?: Event[]; // Optional: if provided, filter out event types with no events
  showUnitValueSelection?: boolean;
  selectedUnitValue?: {eventTypeId: string; valueConfigId: string} | undefined;
  onUnitValueChange?: (unitValue: {eventTypeId: string; valueConfigId: string} | undefined) => void;
  title?: string; // Optional: custom title for the modal
}

const EventTypeFilterModal: React.FC<EventTypeFilterModalProps> = ({
  visible,
  eventTypes,
  selectedEventTypeIds,
  onClose,
  onSelectionChange,
  events,
  showUnitValueSelection = false,
  selectedUnitValue,
  onUnitValueChange,
  title = 'Filter event types',
}) => {
  const [expandedEventTypeId, setExpandedEventTypeId] = useState<string | null>(null);

  // Filter event types to only show those that have events logged
  const filteredEventTypes = useMemo(() => {
    // If events prop is not provided (undefined or null), show all types (for backward compatibility with GraphScreen)
    if (events === undefined || events === null) {
      return eventTypes;
    }
    
    // Events prop is provided - filter to only show event types that have logged events
    // Ensure events is an array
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
    return eventTypes.filter(type => eventTypeIdsWithEvents.has(type.id));
  }, [eventTypes, events]);
  
  // Check if we should show empty state (events prop provided but no events logged)
  const showEmptyState = useMemo(() => {
    const hasEventsProp = events !== undefined && events !== null;
    const eventsIsEmpty = Array.isArray(events) && events.length === 0;
    return hasEventsProp && (eventsIsEmpty || filteredEventTypes.length === 0);
  }, [events, filteredEventTypes.length]);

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
    onSelectionChange(filteredEventTypes.map(type => type.id));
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
            <Text variant="subheading">{title}</Text>
            <TouchableOpacity onPress={onClose}>
              <Text style={styles.close}>✕</Text>
            </TouchableOpacity>
          </View>

          {filteredEventTypes.length > 0 && (
            <View style={styles.actions}>
              <TouchableOpacity
                style={styles.actionButton}
                onPress={selectAllEventTypes}>
                <Text variant="label" color="primary">Select All</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.actionButton}
                onPress={deselectAllEventTypes}>
                <Text variant="label" color="primary">Deselect All</Text>
              </TouchableOpacity>
            </View>
          )}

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
              
              // Event types - expandable with unit values  
              return filteredEventTypes.map(type => {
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
            });
            })()}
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
  checkmark: {
    color: '#FFFFFF',
    fontSize: 18,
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
  emptyState: {
    paddingVertical: theme.spacing.xl,
    paddingHorizontal: theme.spacing.lg,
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
  footer: {
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.md,
    paddingBottom: theme.spacing.lg,
  },
});

export default EventTypeFilterModal;

