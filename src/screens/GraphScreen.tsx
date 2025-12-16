import React, {useState, useEffect} from 'react';
import {View, StyleSheet, Dimensions, ScrollView, TouchableOpacity, Modal} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import {Card, Text, Button, theme} from '../design-system';
import StorageService from '../services/StorageService';
import {Event, EventType} from '../types';

const screenWidth = Dimensions.get('window').width;

interface DataPoint {
  date: string;
  dayLabel: string;
  count: number;
  eventsByType: {[typeId: string]: number};
}

type DateRangeOption = 'last7' | 'last30' | 'last90' | 'alltime' | 'custom';

const GraphScreen = () => {
  const [data, setData] = useState<DataPoint[]>([]);
  const [eventTypes, setEventTypes] = useState<EventType[]>([]);
  const [totalEvents, setTotalEvents] = useState(0);
  const [selectedDateRange, setSelectedDateRange] = useState<DateRangeOption>('last7');
  const [showDateRangeModal, setShowDateRangeModal] = useState(false);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [visibleEventTypes, setVisibleEventTypes] = useState<Set<string>>(new Set());
  
  // Custom date range state
  const [customStartDate, setCustomStartDate] = useState(new Date());
  const [customEndDate, setCustomEndDate] = useState(new Date());
  const [showStartDatePicker, setShowStartDatePicker] = useState(false);
  const [showEndDatePicker, setShowEndDatePicker] = useState(false);

  useEffect(() => {
    loadData();
    loadVisibleEventTypes();
  }, []);

  useEffect(() => {
    loadData();
  }, [selectedDateRange, customStartDate, customEndDate]);

  const loadVisibleEventTypes = async () => {
    try {
      const saved = await StorageService.getVisibleEventTypes();
      if (saved !== null) {
        setVisibleEventTypes(new Set(saved));
      }
    } catch (error) {
      console.error('Error loading visible event types:', error);
    }
  };

  const saveVisibleEventTypes = async (typeIds: string[]) => {
    try {
      await StorageService.saveVisibleEventTypes(typeIds);
    } catch (error) {
      console.error('Error saving visible event types:', error);
    }
  };

  const loadData = async () => {
    try {
      const events = await StorageService.getEvents();
      const types = await StorageService.getEventTypes();
      setEventTypes(types);

      // Initialize visible event types if empty
      if (visibleEventTypes.size === 0 && types.length > 0) {
        const allTypeIds = types.map(t => t.id);
        setVisibleEventTypes(new Set(allTypeIds));
      }

      // Get date range based on selection
      const days = getDaysForDateRange();
      const processedData = processEventsData(events, days);
      setData(processedData);
      setTotalEvents(events.length);
    } catch (error) {
      console.error('Error loading graph data:', error);
    }
  };

  const getDaysForDateRange = (): Date[] => {
    const days: Date[] = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let startDate: Date;
    let endDate: Date = new Date(today);

    if (selectedDateRange === 'custom') {
      startDate = new Date(customStartDate);
      startDate.setHours(0, 0, 0, 0);
      endDate = new Date(customEndDate);
      endDate.setHours(0, 0, 0, 0);
    } else {
      let numDays: number;
      switch (selectedDateRange) {
        case 'last7':
          numDays = 7;
          break;
        case 'last30':
          numDays = 30;
          break;
        case 'last90':
          numDays = 90;
          break;
        case 'alltime':
          numDays = 365; // Max 1 year
          break;
        default:
          numDays = 7;
      }
      
      startDate = new Date(today);
      startDate.setDate(today.getDate() - (numDays - 1));
    }

    const currentDate = new Date(startDate);
    while (currentDate <= endDate) {
      days.push(new Date(currentDate));
      currentDate.setDate(currentDate.getDate() + 1);
    }
    return days;
  };

  const processEventsData = (events: Event[], days: Date[]): DataPoint[] => {
    // Filter events by visible event types
    const filteredEvents = visibleEventTypes.size > 0 
      ? events.filter(e => visibleEventTypes.has(e.typeId))
      : events;
    return days.map(day => {
      const dayStart = day.getTime();
      const dayEnd = dayStart + 24 * 60 * 60 * 1000;

      // Filter events for this day
      const dayEvents = filteredEvents.filter(
        e => e.timestamp >= dayStart && e.timestamp < dayEnd,
      );

      // Count events by type
      const eventsByType: {[typeId: string]: number} = {};
      dayEvents.forEach(event => {
        eventsByType[event.typeId] = (eventsByType[event.typeId] || 0) + 1;
      });

      return {
        date: day.toISOString().split('T')[0],
        dayLabel: day.toLocaleDateString('en-US', {weekday: 'short'}),
        count: dayEvents.length,
        eventsByType,
      };
    });
  };

  const maxCount = Math.max(...data.map(d => d.count), 1);

  const getEventTypeColor = (typeId: string): string => {
    const type = eventTypes.find(t => t.id === typeId);
    return type?.color || theme.colors.primary;
  };

  const toggleEventTypeVisibility = (typeId: string) => {
    const newVisible = new Set(visibleEventTypes);
    if (newVisible.has(typeId)) {
      newVisible.delete(typeId);
    } else {
      newVisible.add(typeId);
    }
    setVisibleEventTypes(newVisible);
    saveVisibleEventTypes(Array.from(newVisible));
    loadData();
  };

  const selectAllEventTypes = () => {
    const allTypeIds = eventTypes.map(t => t.id);
    setVisibleEventTypes(new Set(allTypeIds));
    saveVisibleEventTypes(allTypeIds);
    loadData();
  };

  const deselectAllEventTypes = () => {
    setVisibleEventTypes(new Set());
    saveVisibleEventTypes([]);
    loadData();
  };

  const getDateRangeLabel = (): string => {
    switch (selectedDateRange) {
      case 'last7':
        return 'Last 7 days';
      case 'last30':
        return 'Last 30 days';
      case 'last90':
        return 'Last 90 days';
      case 'alltime':
        return 'All time';
      case 'custom':
        const start = customStartDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        const end = customEndDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        return `${start} - ${end}`;
      default:
        return 'Last 7 days';
    }
  };

  const formatDateForPicker = (date: Date): string => {
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const visibleEventTypesArray = eventTypes.filter(t => visibleEventTypes.has(t.id));
  const hiddenCount = eventTypes.length - visibleEventTypesArray.length;

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Text variant="heading">Graph</Text>
          {/* Filter Button */}
          <TouchableOpacity
            style={styles.filterButton}
            onPress={() => setShowFilterModal(true)}>
            <Text style={styles.filterButtonText}>🎨</Text>
            {hiddenCount > 0 && (
              <View style={styles.filterBadge}>
                <Text style={styles.filterBadgeText}>{hiddenCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
        <Text variant="body" color="textSecondary">
          {totalEvents} events
        </Text>

        {/* Date Range Selector Row */}
        <View style={styles.dateRangeRow}>
          <TouchableOpacity
            style={styles.dateRangeDropdown}
            onPress={() => setShowDateRangeModal(true)}>
            <Text style={styles.dateRangeDropdownText}>{getDateRangeLabel()}</Text>
            <Text style={styles.dropdownArrow}>▼</Text>
          </TouchableOpacity>
        </View>

        {/* Custom Date Range Picker Cards */}
        {selectedDateRange === 'custom' && (
          <View style={styles.customDatePickerRow}>
            <TouchableOpacity
              style={styles.datePickerCard}
              onPress={() => setShowStartDatePicker(true)}>
              <Text style={styles.datePickerLabel}>From</Text>
              <Text style={styles.datePickerValue}>{formatDateForPicker(customStartDate)}</Text>
            </TouchableOpacity>
            
            <Text style={styles.dateArrow}>→</Text>
            
            <TouchableOpacity
              style={styles.datePickerCard}
              onPress={() => setShowEndDatePicker(true)}>
              <Text style={styles.datePickerLabel}>To</Text>
              <Text style={styles.datePickerValue}>{formatDateForPicker(customEndDate)}</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      <Card padding="lg" style={styles.chartCard}>
        {data.length > 0 && data.some(d => d.count > 0) ? (
          <View style={styles.chartContainer}>
            <View style={styles.chart}>
              {data.map((point, index) => {
                const height = (point.count / maxCount) * 200;
                const eventTypeIds = Object.keys(point.eventsByType);

                return (
                  <View key={index} style={styles.barContainer}>
                    {point.count > 0 ? (
                      <View style={styles.barStack}>
                        {eventTypeIds.map((typeId, typeIndex) => {
                          const typeCount = point.eventsByType[typeId];
                          const typeHeight = (typeCount / maxCount) * 200;
                          return (
                            <View
                              key={typeId}
                              style={[
                                styles.barSegment,
                                {
                                  height: Math.max(typeHeight, 4),
                                  backgroundColor: getEventTypeColor(typeId),
                                  borderTopLeftRadius:
                                    typeIndex === eventTypeIds.length - 1
                                      ? theme.borderRadius.sm
                                      : 0,
                                  borderTopRightRadius:
                                    typeIndex === eventTypeIds.length - 1
                                      ? theme.borderRadius.sm
                                      : 0,
                                  borderBottomLeftRadius:
                                    typeIndex === 0 ? theme.borderRadius.sm : 0,
                                  borderBottomRightRadius:
                                    typeIndex === 0 ? theme.borderRadius.sm : 0,
                                },
                              ]}
                            />
                          );
                        })}
                      </View>
                    ) : (
                      <View style={[styles.emptyBar]} />
                    )}
                    <Text variant="caption" style={styles.barLabel}>
                      {point.dayLabel}
                    </Text>
                    {point.count > 0 && (
                      <Text variant="caption" style={styles.barValue}>
                        {point.count}
                      </Text>
                    )}
                  </View>
                );
              })}
            </View>

            {/* Legend - Only show visible event types */}
            <View style={styles.legend}>
              {visibleEventTypesArray.map(type => (
                <View key={type.id} style={styles.legendItem}>
                  <View
                    style={[
                      styles.legendColor,
                      {backgroundColor: type.color},
                    ]}
                  />
                  <Text variant="caption" style={styles.legendText}>
                    {type.name}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        ) : (
          <View style={styles.emptyState}>
            <Text variant="body" color="textSecondary" style={styles.emptyText}>
              No data to display yet.{'\n'}Record some events to see them here!
            </Text>
          </View>
        )}
      </Card>

      {/* Date Range Selection Modal */}
      <Modal
        visible={showDateRangeModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDateRangeModal(false)}>
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => setShowDateRangeModal(false)}
          />
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Date Range</Text>
              <TouchableOpacity onPress={() => setShowDateRangeModal(false)}>
                <Text style={styles.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>
            
            {[
              {label: 'Last 7 days', value: 'last7' as DateRangeOption},
              {label: 'Last 30 days', value: 'last30' as DateRangeOption},
              {label: 'Last 90 days', value: 'last90' as DateRangeOption},
              {label: 'All time', value: 'alltime' as DateRangeOption},
              {label: 'Custom range', value: 'custom' as DateRangeOption},
            ].map(option => (
              <TouchableOpacity
                key={option.value}
                style={[
                  styles.dateRangeOption,
                  selectedDateRange === option.value && styles.dateRangeOptionSelected
                ]}
                onPress={() => {
                  setSelectedDateRange(option.value);
                  setShowDateRangeModal(false);
                }}>
                <Text style={[
                  styles.dateRangeOptionText,
                  selectedDateRange === option.value && styles.dateRangeOptionTextSelected
                ]}>
                  {option.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </Modal>

      {/* Event Type Filter Modal */}
      {showFilterModal && (
        <Modal transparent animationType="fade">
          <View style={styles.filterModalOverlay}>
            <TouchableOpacity
              style={styles.filterModalBackdrop}
              activeOpacity={1}
              onPress={() => setShowFilterModal(false)}
            />
            <View style={styles.filterModalContainer}>
              <View style={styles.filterModalHeader}>
                <Text variant="subheading">Filter Event Types</Text>
                <TouchableOpacity onPress={() => setShowFilterModal(false)}>
                  <Text style={styles.filterModalClose}>✕</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.filterModalActions}>
                <TouchableOpacity
                  style={styles.filterModalActionButton}
                  onPress={selectAllEventTypes}>
                  <Text variant="label" color="primary">Select All</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.filterModalActionButton}
                  onPress={deselectAllEventTypes}>
                  <Text variant="label" color="textSecondary">Deselect All</Text>
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.filterModalList}>
                {eventTypes.map(type => (
                  <TouchableOpacity
                    key={type.id}
                    style={styles.filterModalItem}
                    onPress={() => toggleEventTypeVisibility(type.id)}>
                    <View style={styles.filterModalItemLeft}>
                      <View
                        style={[
                          styles.filterModalCheckbox,
                          {borderColor: type.color},
                          visibleEventTypes.has(type.id) && {
                            backgroundColor: type.color,
                            borderColor: type.color,
                          },
                        ]}>
                        {visibleEventTypes.has(type.id) && (
                          <Text style={styles.filterModalCheckmark}>✓</Text>
                        )}
                      </View>
                      {type.icon && (
                        <Text style={styles.filterModalEmoji}>{type.icon}</Text>
                      )}
                      <Text variant="body">{type.name}</Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <View style={styles.filterModalFooter}>
                <Button
                  title="Done"
                  onPress={() => setShowFilterModal(false)}
                  variant="primary"
                  size="medium"
                />
              </View>
            </View>
          </View>
        </Modal>
      )}

      {/* Date Pickers */}
      {showStartDatePicker && (
        <DateTimePicker
          value={customStartDate}
          mode="date"
          display="default"
          onChange={(event, date) => {
            setShowStartDatePicker(false);
            if (date) setCustomStartDate(date);
          }}
        />
      )}
      {showEndDatePicker && (
        <DateTimePicker
          value={customEndDate}
          mode="date"
          display="default"
          onChange={(event, date) => {
            setShowEndDatePicker(false);
            if (date) setCustomEndDate(date);
          }}
        />
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.surface,
  },
  header: {
    padding: theme.spacing.lg,
    paddingBottom: theme.spacing.md,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.xs,
  },
  dateRangeRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  dateRangeDropdown: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  dateRangeDropdownText: {
    fontSize: theme.typography.fontSize.md,
    color: theme.colors.text,
  },
  dropdownArrow: {
    fontSize: 12,
    color: theme.colors.textSecondary,
  },
  customDatePickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  datePickerCard: {
    flex: 1,
    padding: theme.spacing.md,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
  },
  datePickerLabel: {
    fontSize: theme.typography.fontSize.sm,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.xs,
  },
  datePickerValue: {
    fontSize: theme.typography.fontSize.md,
    color: theme.colors.text,
    fontWeight: theme.typography.fontWeight.semibold,
  },
  dateArrow: {
    fontSize: 20,
    color: theme.colors.textSecondary,
  },
  filterButton: {
    position: 'relative',
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterButtonText: {
    fontSize: 20,
  },
  filterBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: theme.colors.primary,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  filterBadgeText: {
    fontSize: 11,
    color: '#FFFFFF',
    fontWeight: theme.typography.fontWeight.bold,
    lineHeight: 20,
  },
  chartCard: {
    margin: theme.spacing.md,
    marginTop: 0,
  },
  chartContainer: {
    marginTop: theme.spacing.md,
  },
  chart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
    height: 250,
    paddingBottom: theme.spacing.lg,
  },
  barContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginHorizontal: 2,
  },
  barStack: {
    width: '80%',
    flexDirection: 'column',
    justifyContent: 'flex-end',
  },
  barSegment: {
    width: '100%',
    minHeight: 4,
  },
  emptyBar: {
    width: '80%',
    height: 4,
    backgroundColor: theme.colors.border,
    borderRadius: theme.borderRadius.sm,
    opacity: 0.3,
  },
  barLabel: {
    marginTop: theme.spacing.xs,
    fontSize: theme.typography.fontSize.xs,
  },
  barValue: {
    marginTop: 2,
    fontWeight: theme.typography.fontWeight.semibold,
    color: theme.colors.text,
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: theme.spacing.lg,
    paddingTop: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    gap: theme.spacing.md,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendColor: {
    width: 12,
    height: 12,
    borderRadius: theme.borderRadius.sm,
    marginRight: theme.spacing.xs,
  },
  legendText: {
    color: theme.colors.textSecondary,
  },
  emptyState: {
    padding: theme.spacing.xxl,
    alignItems: 'center',
  },
  emptyText: {
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.lg,
  },
  modalBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  modalContainer: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: theme.colors.surfaceElevated,
    borderRadius: theme.borderRadius.xl,
    padding: theme.spacing.lg,
    ...theme.shadows.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.lg,
    paddingBottom: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  modalTitle: {
    fontSize: theme.typography.fontSize.xl,
    fontWeight: theme.typography.fontWeight.bold,
    color: theme.colors.text,
  },
  modalClose: {
    fontSize: 24,
    color: theme.colors.textSecondary,
    fontWeight: theme.typography.fontWeight.regular,
  },
  dateRangeOption: {
    paddingVertical: theme.spacing.lg,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
  },
  dateRangeOptionSelected: {
    backgroundColor: theme.colors.primary + '20',
  },
  dateRangeOptionText: {
    fontSize: theme.typography.fontSize.md,
    color: theme.colors.text,
  },
  dateRangeOptionTextSelected: {
    color: theme.colors.primary,
    fontWeight: theme.typography.fontWeight.semibold,
  },
  filterModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.lg,
  },
  filterModalBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  filterModalContainer: {
    backgroundColor: theme.colors.surfaceElevated,
    borderRadius: theme.borderRadius.xl,
    width: '100%',
    maxWidth: 400,
    maxHeight: '80%',
    overflow: 'hidden',
  },
  filterModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: theme.spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  filterModalClose: {
    fontSize: 24,
    color: theme.colors.text,
    lineHeight: 24,
  },
  filterModalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  filterModalActionButton: {
    padding: theme.spacing.xs,
  },
  filterModalList: {
    maxHeight: 400,
  },
  filterModalItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  filterModalItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  filterModalCheckbox: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterModalCheckmark: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: theme.typography.fontWeight.bold,
    lineHeight: 20,
  },
  filterModalEmoji: {
    fontSize: 20,
    lineHeight: 24,
  },
  filterModalFooter: {
    padding: theme.spacing.lg,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
});

export default GraphScreen;
