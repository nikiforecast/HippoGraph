import React, {useState, useEffect} from 'react';
import {View, StyleSheet, Dimensions, ScrollView} from 'react-native';
import {Card, Text, theme} from '../design-system';
import StorageService from '../services/StorageService';
import {Event, EventType} from '../types';

const screenWidth = Dimensions.get('window').width;

interface DataPoint {
  date: string;
  dayLabel: string;
  count: number;
  eventsByType: {[typeId: string]: number};
}

const GraphScreen = () => {
  const [data, setData] = useState<DataPoint[]>([]);
  const [eventTypes, setEventTypes] = useState<EventType[]>([]);
  const [totalEvents, setTotalEvents] = useState(0);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const events = await StorageService.getEvents();
      const types = await StorageService.getEventTypes();
      setEventTypes(types);

      // Get last 7 days of data
      const last7Days = getLast7Days();
      const processedData = processEventsData(events, last7Days);
      setData(processedData);
      setTotalEvents(events.length);
    } catch (error) {
      console.error('Error loading graph data:', error);
    }
  };

  const getLast7Days = (): Date[] => {
    const days: Date[] = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let i = 6; i >= 0; i--) {
      const day = new Date(today);
      day.setDate(today.getDate() - i);
      days.push(day);
    }
    return days;
  };

  const processEventsData = (events: Event[], days: Date[]): DataPoint[] => {
    return days.map(day => {
      const dayStart = day.getTime();
      const dayEnd = dayStart + 24 * 60 * 60 * 1000;

      // Filter events for this day
      const dayEvents = events.filter(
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

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text variant="heading">Graph</Text>
        <Text variant="body" color="textSecondary">
          Last 7 days • {totalEvents} total events
        </Text>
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

            {/* Legend */}
            <View style={styles.legend}>
              {eventTypes.map(type => (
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
});

export default GraphScreen;
