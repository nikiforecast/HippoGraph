import React, {useState, useEffect} from 'react';
import {View, StyleSheet, Dimensions, ScrollView, TouchableOpacity, Platform, Modal} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import {Ionicons} from '@expo/vector-icons';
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

type DateRangePreset = '7days' | '30days' | '90days' | 'all' | 'custom';

const GraphScreen = () => {
  const [data, setData] = useState<DataPoint[]>([]);
  const [eventTypes, setEventTypes] = useState<EventType[]>([]);
  const [totalEvents, setTotalEvents] = useState(0);
  const [dateRange, setDateRange] = useState<string>('');
  const [selectedPreset, setSelectedPreset] = useState<DateRangePreset>('7days');
  const [showPresetMenu, setShowPresetMenu] = useState(false);
  const [customStartDate, setCustomStartDate] = useState(new Date());
  const [customEndDate, setCustomEndDate] = useState(new Date());
  const [showStartDatePicker, setShowStartDatePicker] = useState(false);
  const [showEndDatePicker, setShowEndDatePicker] = useState(false);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [visibleEventTypes, setVisibleEventTypes] = useState<Set<string>>(new Set());

  useEffect(() => {
    loadData();
  }, [selectedPreset, customStartDate, customEndDate]);

  // Initialize visible event types when event types load
  useEffect(() => {
    if (eventTypes.length > 0 && visibleEventTypes.size === 0) {
      setVisibleEventTypes(new Set(eventTypes.map(t => t.id)));
    }
  }, [eventTypes]);

  const loadData = async () => {
    try {
      const allEvents = await StorageService.getEvents();
      const types = await StorageService.getEventTypes();
      setEventTypes(types);

      if (allEvents.length === 0) {
        setData([]);
        setTotalEvents(0);
        setDateRange('');
        return;
      }

      // Filter events based on selected date range
      const {startDate, endDate} = getDateRangeFromPreset();
      const filteredEvents = allEvents.filter(
        e => e.timestamp >= startDate.getTime() && e.timestamp <= endDate.getTime()
      );

      if (filteredEvents.length === 0) {
        setData([]);
        setTotalEvents(0);
        setDateRange('No events in this range');
        return;
      }

      // Intelligently group and process data
      const {processedData, rangeLabel} = processEventsIntelligently(filteredEvents, startDate, endDate);
      setData(processedData);
      setTotalEvents(filteredEvents.length);
      setDateRange(rangeLabel);
    } catch (error) {
      console.error('Error loading graph data:', error);
    }
  };

  const getDateRangeFromPreset = (): {startDate: Date, endDate: Date} => {
    const today = new Date();
    today.setHours(23, 59, 59, 999);
    const endDate = new Date(today);

    let startDate = new Date();
    startDate.setHours(0, 0, 0, 0);

    switch (selectedPreset) {
      case '7days':
        startDate.setDate(today.getDate() - 6);
        break;
      case '30days':
        startDate.setDate(today.getDate() - 29);
        break;
      case '90days':
        startDate.setDate(today.getDate() - 89);
        break;
      case 'custom':
        startDate = new Date(customStartDate);
        startDate.setHours(0, 0, 0, 0);
        const customEnd = new Date(customEndDate);
        customEnd.setHours(23, 59, 59, 999);
        return {startDate, endDate: customEnd};
      case 'all':
      default:
        // Return a date far in the past for 'all'
        startDate = new Date(0);
        break;
    }

    return {startDate, endDate};
  };

  const processEventsIntelligently = (events: Event[], rangeStart: Date, rangeEnd: Date): {processedData: DataPoint[], rangeLabel: string} => {
    const startDate = new Date(rangeStart);
    startDate.setHours(0, 0, 0, 0);
    
    const endDate = new Date(rangeEnd);
    endDate.setHours(0, 0, 0, 0);
    
    // Calculate days span
    const daysSpan = Math.ceil((endDate.getTime() - startDate.getTime()) / (24 * 60 * 60 * 1000)) + 1;
    
    let processedData: DataPoint[];
    let rangeLabel: string;
    
    if (daysSpan <= 14) {
      // Daily view for 2 weeks or less
      processedData = processByDay(events, startDate, endDate);
      rangeLabel = getPresetLabel();
    } else if (daysSpan <= 90) {
      // Weekly view for up to 3 months
      processedData = processByWeek(events, startDate, endDate);
      rangeLabel = getPresetLabel();
    } else {
      // Monthly view for longer periods
      processedData = processByMonth(events, startDate, endDate);
      rangeLabel = getPresetLabel();
    }
    
    return {processedData, rangeLabel};
  };

  const getPresetLabel = (): string => {
    switch (selectedPreset) {
      case '7days':
        return 'Last 7 days';
      case '30days':
        return 'Last 30 days';
      case '90days':
        return 'Last 90 days';
      case 'custom':
        const start = customStartDate.toLocaleDateString('en-US', {month: 'short', day: 'numeric'});
        const end = customEndDate.toLocaleDateString('en-US', {month: 'short', day: 'numeric'});
        return `${start} - ${end}`;
      case 'all':
      default:
        return 'All time';
    }
  };

  const processByDay = (events: Event[], startDate: Date, endDate: Date): DataPoint[] => {
    const days: DataPoint[] = [];
    const currentDay = new Date(startDate);
    
    while (currentDay <= endDate) {
      const dayStart = currentDay.getTime();
      const dayEnd = dayStart + 24 * 60 * 60 * 1000;
      
      const dayEvents = events.filter(e => e.timestamp >= dayStart && e.timestamp < dayEnd);
      const eventsByType: {[typeId: string]: number} = {};
      dayEvents.forEach(event => {
        eventsByType[event.typeId] = (eventsByType[event.typeId] || 0) + 1;
      });
      
      days.push({
        date: currentDay.toISOString().split('T')[0],
        dayLabel: currentDay.toLocaleDateString('en-US', {weekday: 'short'}),
        count: dayEvents.length,
        eventsByType,
      });
      
      currentDay.setDate(currentDay.getDate() + 1);
    }
    
    return days;
  };

  const processByWeek = (events: Event[], startDate: Date, endDate: Date): DataPoint[] => {
    const weeks: DataPoint[] = [];
    
    // Start from the beginning of the week containing startDate
    const currentWeekStart = new Date(startDate);
    const dayOfWeek = currentWeekStart.getDay(); // 0 = Sunday
    currentWeekStart.setDate(currentWeekStart.getDate() - dayOfWeek); // Go back to Sunday
    
    while (currentWeekStart <= endDate) {
      const weekStart = currentWeekStart.getTime();
      const weekEnd = weekStart + 7 * 24 * 60 * 60 * 1000;
      
      const weekEvents = events.filter(e => e.timestamp >= weekStart && e.timestamp < weekEnd);
      const eventsByType: {[typeId: string]: number} = {};
      weekEvents.forEach(event => {
        eventsByType[event.typeId] = (eventsByType[event.typeId] || 0) + 1;
      });
      
      // Label: "Dec 1" or "12/1" for the start of the week
      const weekLabel = currentWeekStart.toLocaleDateString('en-US', {month: 'short', day: 'numeric'});
      
      weeks.push({
        date: currentWeekStart.toISOString().split('T')[0],
        dayLabel: weekLabel,
        count: weekEvents.length,
        eventsByType,
      });
      
      currentWeekStart.setDate(currentWeekStart.getDate() + 7);
    }
    
    return weeks;
  };

  const processByMonth = (events: Event[], startDate: Date, endDate: Date): DataPoint[] => {
    const months: DataPoint[] = [];
    
    // Start from the first day of the month containing startDate
    const currentMonthStart = new Date(startDate.getFullYear(), startDate.getMonth(), 1);
    
    while (currentMonthStart <= endDate) {
      const monthStart = currentMonthStart.getTime();
      const nextMonth = new Date(currentMonthStart.getFullYear(), currentMonthStart.getMonth() + 1, 1);
      const monthEnd = nextMonth.getTime();
      
      const monthEvents = events.filter(e => e.timestamp >= monthStart && e.timestamp < monthEnd);
      const eventsByType: {[typeId: string]: number} = {};
      monthEvents.forEach(event => {
        eventsByType[event.typeId] = (eventsByType[event.typeId] || 0) + 1;
      });
      
      // Label: "Dec" or "Dec '23" if not current year
      const monthLabel = currentMonthStart.toLocaleDateString('en-US', {
        month: 'short',
        year: currentMonthStart.getFullYear() !== new Date().getFullYear() ? '2-digit' : undefined,
      });
      
      months.push({
        date: currentMonthStart.toISOString().split('T')[0],
        dayLabel: monthLabel,
        count: monthEvents.length,
        eventsByType,
      });
      
      currentMonthStart.setMonth(currentMonthStart.getMonth() + 1);
    }
    
    return months;
  };

  const maxCount = Math.max(...data.map(d => d.count), 1);

  const getEventTypeColor = (typeId: string): string => {
    const type = eventTypes.find(t => t.id === typeId);
    return type?.color || theme.colors.primary;
  };

  const handlePresetChange = (preset: DateRangePreset) => {
    setSelectedPreset(preset);
    setShowPresetMenu(false);
    
    // Initialize custom dates to last 7 days if switching to custom
    if (preset === 'custom') {
      const end = new Date();
      const start = new Date();
      start.setDate(end.getDate() - 6);
      setCustomStartDate(start);
      setCustomEndDate(end);
    }
  };

  const toggleEventTypeVisibility = (typeId: string) => {
    const newVisible = new Set(visibleEventTypes);
    if (newVisible.has(typeId)) {
      newVisible.delete(typeId);
    } else {
      newVisible.add(typeId);
    }
    setVisibleEventTypes(newVisible);
  };

  const selectAllEventTypes = () => {
    setVisibleEventTypes(new Set(eventTypes.map(t => t.id)));
  };

  const deselectAllEventTypes = () => {
    setVisibleEventTypes(new Set());
  };

  // Filter data based on visible event types
  const filteredData = data.map(point => {
    const filteredEventsByType: {[typeId: string]: number} = {};
    let filteredCount = 0;
    
    Object.keys(point.eventsByType).forEach(typeId => {
      if (visibleEventTypes.has(typeId)) {
        filteredEventsByType[typeId] = point.eventsByType[typeId];
        filteredCount += point.eventsByType[typeId];
      }
    });
    
    return {
      ...point,
      eventsByType: filteredEventsByType,
      count: filteredCount,
    };
  });

  const filteredMaxCount = Math.max(...filteredData.map(d => d.count), 1);
  const visibleEventTypesArray = eventTypes.filter(t => visibleEventTypes.has(t.id));

  return (
    <ScrollView 
      style={styles.container}
      contentContainerStyle={styles.scrollContent}>
      <View style={styles.header}>
        <Text variant="heading">Graph</Text>
        {dateRange && (
          <Text variant="body" color="textSecondary">
            {totalEvents} events
          </Text>
        )}
      </View>

      {/* Date Range Selector and Filter */}
      <View style={styles.filterContainer}>
        <TouchableOpacity
          style={styles.filterButton}
          onPress={() => setShowPresetMenu(!showPresetMenu)}>
          <Text variant="body" style={styles.filterButtonText}>
            {getPresetLabel()}
          </Text>
          <Text style={styles.filterButtonIcon}>▼</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.typeFilterButton}
          onPress={() => setShowFilterModal(true)}>
          <Ionicons 
            name="funnel-outline" 
            size={22} 
            color={theme.colors.text} 
          />
          {visibleEventTypes.size < eventTypes.length && (
            <View style={styles.filterBadge}>
              <Text style={styles.filterBadgeText}>{visibleEventTypes.size}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* Date Range Preset Modal */}
      {showPresetMenu && (
        <Modal transparent animationType="fade">
          <View style={styles.filterModalOverlay}>
            <TouchableOpacity
              style={styles.filterModalBackdrop}
              activeOpacity={1}
              onPress={() => setShowPresetMenu(false)}
            />
            <View style={styles.presetMenuModal}>
              <View style={styles.filterModalHeader}>
                <Text variant="subheading">Select Date Range</Text>
                <TouchableOpacity onPress={() => setShowPresetMenu(false)}>
                  <Text style={styles.filterModalClose}>✕</Text>
                </TouchableOpacity>
              </View>
              <TouchableOpacity
                style={[styles.presetOption, selectedPreset === '7days' && styles.presetOptionActive]}
                onPress={() => handlePresetChange('7days')}>
                <Text style={[styles.presetOptionText, selectedPreset === '7days' && styles.presetOptionTextActive]}>
                  Last 7 days
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.presetOption, selectedPreset === '30days' && styles.presetOptionActive]}
                onPress={() => handlePresetChange('30days')}>
                <Text style={[styles.presetOptionText, selectedPreset === '30days' && styles.presetOptionTextActive]}>
                  Last 30 days
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.presetOption, selectedPreset === '90days' && styles.presetOptionActive]}
                onPress={() => handlePresetChange('90days')}>
                <Text style={[styles.presetOptionText, selectedPreset === '90days' && styles.presetOptionTextActive]}>
                  Last 90 days
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.presetOption, selectedPreset === 'all' && styles.presetOptionActive]}
                onPress={() => handlePresetChange('all')}>
                <Text style={[styles.presetOptionText, selectedPreset === 'all' && styles.presetOptionTextActive]}>
                  All time
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.presetOption,
                  {borderBottomWidth: 0},
                  selectedPreset === 'custom' && styles.presetOptionActive
                ]}
                onPress={() => handlePresetChange('custom')}>
                <Text style={[styles.presetOptionText, selectedPreset === 'custom' && styles.presetOptionTextActive]}>
                  Custom range
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}

      {/* Custom Date Range Picker */}
      {selectedPreset === 'custom' && (
        <View style={styles.customDateContainer}>
          <TouchableOpacity
            style={styles.dateButton}
            onPress={() => setShowStartDatePicker(true)}>
            <Text variant="caption" color="textSecondary">From</Text>
            <Text variant="body">{customStartDate.toLocaleDateString('en-US', {month: 'short', day: 'numeric', year: 'numeric'})}</Text>
          </TouchableOpacity>

          <Text variant="body" color="textSecondary">→</Text>

          <TouchableOpacity
            style={styles.dateButton}
            onPress={() => setShowEndDatePicker(true)}>
            <Text variant="caption" color="textSecondary">To</Text>
            <Text variant="body">{customEndDate.toLocaleDateString('en-US', {month: 'short', day: 'numeric', year: 'numeric'})}</Text>
          </TouchableOpacity>
        </View>
      )}

      <Card padding="lg" style={styles.chartCard}>
        {filteredData.length > 0 && filteredData.some(d => d.count > 0) ? (
          <View style={styles.chartContainer}>
            <View style={styles.chart}>
              {filteredData.map((point, index) => {
                const height = (point.count / filteredMaxCount) * 200;
                const eventTypeIds = Object.keys(point.eventsByType);

                return (
                  <View key={index} style={styles.barContainer}>
                    {point.count > 0 ? (
                      <View style={styles.barStack}>
                        {eventTypeIds.map((typeId, typeIndex) => {
                          const typeCount = point.eventsByType[typeId];
                          const typeHeight = (typeCount / filteredMaxCount) * 200;
                          return (
                            <View
                              key={typeId}
                              style={[
                                styles.barSegment,
                                {
                                  height: Math.max(typeHeight, 4),
                                  backgroundColor: getEventTypeColor(typeId),
                                },
                              ]}
                            />
                          );
                        })}
                      </View>
                    ) : (
                      <View style={styles.emptyBar} />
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

            {/* Legend */}
            <View style={styles.legend}>
              {visibleEventTypesArray.map(type => (
                <View key={type.id} style={styles.legendItem}>
                  <View
                    style={[
                      styles.legendColor,
                      {backgroundColor: type.color},
                    ]}
                  />
                  {type.icon && (
                    <Text style={styles.legendEmoji}>{type.icon}</Text>
                  )}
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

      {/* Date Pickers for Custom Range */}
      {showStartDatePicker && Platform.OS === 'ios' && (
        <Modal transparent animationType="fade">
          <View style={styles.pickerModalOverlay}>
            <TouchableOpacity
              style={styles.pickerBackdrop}
              activeOpacity={1}
              onPress={() => setShowStartDatePicker(false)}
            />
            <View style={styles.pickerContainer}>
              <View style={styles.pickerHeader}>
                <TouchableOpacity onPress={() => setShowStartDatePicker(false)}>
                  <Text style={styles.pickerButton}>Done</Text>
                </TouchableOpacity>
              </View>
              <DateTimePicker
                value={customStartDate}
                mode="date"
                display="spinner"
                onChange={(event, date) => {
                  if (date) {
                    setCustomStartDate(date);
                  }
                }}
                themeVariant="dark"
                textColor={theme.colors.text}
                maximumDate={customEndDate}
              />
            </View>
          </View>
        </Modal>
      )}

      {showStartDatePicker && Platform.OS === 'android' && (
        <DateTimePicker
          value={customStartDate}
          mode="date"
          display="default"
          onChange={(event, date) => {
            setShowStartDatePicker(false);
            if (date) {
              setCustomStartDate(date);
            }
          }}
          maximumDate={customEndDate}
        />
      )}

      {showEndDatePicker && Platform.OS === 'ios' && (
        <Modal transparent animationType="fade">
          <View style={styles.pickerModalOverlay}>
            <TouchableOpacity
              style={styles.pickerBackdrop}
              activeOpacity={1}
              onPress={() => setShowEndDatePicker(false)}
            />
            <View style={styles.pickerContainer}>
              <View style={styles.pickerHeader}>
                <TouchableOpacity onPress={() => setShowEndDatePicker(false)}>
                  <Text style={styles.pickerButton}>Done</Text>
                </TouchableOpacity>
              </View>
              <DateTimePicker
                value={customEndDate}
                mode="date"
                display="spinner"
                onChange={(event, date) => {
                  if (date) {
                    setCustomEndDate(date);
                  }
                }}
                themeVariant="dark"
                textColor={theme.colors.text}
                minimumDate={customStartDate}
                maximumDate={new Date()}
              />
            </View>
          </View>
        </Modal>
      )}

      {showEndDatePicker && Platform.OS === 'android' && (
        <DateTimePicker
          value={customEndDate}
          mode="date"
          display="default"
          onChange={(event, date) => {
            setShowEndDatePicker(false);
            if (date) {
              setCustomEndDate(date);
            }
          }}
          minimumDate={customStartDate}
          maximumDate={new Date()}
        />
      )}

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
                          visibleEventTypes.has(type.id) && styles.filterModalCheckboxChecked,
                        ]}>
                        {visibleEventTypes.has(type.id) && (
                          <Text style={styles.filterModalCheckmark}>✓</Text>
                        )}
                      </View>
                      <View
                        style={[
                          styles.filterModalColorDot,
                          {backgroundColor: type.color},
                        ]}
                      />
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
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.surface,
  },
  scrollContent: {
    paddingBottom: 120, // Extra padding for tab bar
  },
  header: {
    padding: theme.spacing.lg,
    paddingBottom: theme.spacing.md,
  },
  filterContainer: {
    flexDirection: 'row',
    paddingHorizontal: theme.spacing.lg,
    marginBottom: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  filterButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: theme.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
  },
  filterButtonText: {
    flex: 1,
  },
  filterButtonIcon: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginLeft: theme.spacing.xs,
  },
  presetMenuModal: {
    backgroundColor: theme.colors.surfaceElevated,
    borderRadius: theme.borderRadius.xl,
    width: '100%',
    maxWidth: 400,
    overflow: 'hidden',
  },
  presetOption: {
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  presetOptionActive: {
    backgroundColor: theme.colors.primary + '20',
  },
  presetOptionText: {
    fontSize: theme.typography.fontSize.md,
    color: theme.colors.text,
  },
  presetOptionTextActive: {
    color: theme.colors.primary,
    fontWeight: theme.typography.fontWeight.semibold,
  },
  customDateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.lg,
    marginBottom: theme.spacing.md,
    gap: theme.spacing.md,
  },
  dateButton: {
    flex: 1,
    backgroundColor: theme.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    alignItems: 'center',
    minHeight: 52,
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
    borderRadius: theme.borderRadius.sm,
    overflow: 'hidden',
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
    fontSize: 10,
    textAlign: 'center',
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
  legendEmoji: {
    fontSize: 14,
    marginRight: theme.spacing.xs,
    lineHeight: 16,
  },
  legendText: {
    color: theme.colors.textSecondary,
  },
  typeFilterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    backgroundColor: theme.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    minWidth: 48,
  },
  filterBadge: {
    position: 'absolute',
    top: -6,
    right: -6,
    backgroundColor: theme.colors.primary,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  filterBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: theme.typography.fontWeight.bold,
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
    width: 24,
    height: 24,
    borderRadius: theme.borderRadius.sm,
    borderWidth: 2,
    borderColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterModalCheckboxChecked: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  filterModalCheckmark: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: theme.typography.fontWeight.bold,
  },
  filterModalColorDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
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
  emptyState: {
    padding: theme.spacing.xxl,
    alignItems: 'center',
  },
  emptyText: {
    textAlign: 'center',
  },
  pickerModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  pickerBackdrop: {
    flex: 1,
  },
  pickerContainer: {
    backgroundColor: theme.colors.surfaceElevated,
    borderTopLeftRadius: theme.borderRadius.xl,
    borderTopRightRadius: theme.borderRadius.xl,
  },
  pickerHeader: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    padding: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  pickerButton: {
    color: theme.colors.primary,
    fontSize: theme.typography.fontSize.md,
    fontWeight: theme.typography.fontWeight.semibold,
  },
});

export default GraphScreen;
