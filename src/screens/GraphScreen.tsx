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
    loadVisibleEventTypes();
  }, []);

  useEffect(() => {
    loadData();
  }, [selectedPreset, customStartDate, customEndDate]);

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

    if (selectedPreset === 'custom') {
      startDate = new Date(customStartDate);
      startDate.setHours(0, 0, 0, 0);
      endDate = new Date(customEndDate);
      endDate.setHours(0, 0, 0, 0);
    } else {
      let numDays: number;
      switch (selectedPreset) {
        case '7days':
          numDays = 7;
          break;
        case '30days':
          numDays = 30;
          break;
        case '90days':
          numDays = 90;
          break;
        case 'all':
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
    lineHeight: 16,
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
