import {Event, EventType, FrequencyData, CorrelationData, TimeRange} from '../types';
import {format, startOfDay, endOfDay, startOfWeek, endOfWeek, startOfMonth, endOfMonth, subDays, subWeeks, subMonths} from 'date-fns';
import StorageService from './StorageService';

class AnalyticsService {
  async getFrequencyData(
    eventTypeId: string,
    timeRange: TimeRange,
  ): Promise<FrequencyData[]> {
    const events = await StorageService.getEventsByTimeRange(
      timeRange.start,
      timeRange.end,
    );
    const filteredEvents = events.filter(e => e.typeId === eventTypeId);

    // Group by date
    const grouped: {[key: string]: number} = {};
    filteredEvents.forEach(event => {
      const date = format(new Date(event.timestamp), 'yyyy-MM-dd');
      grouped[date] = (grouped[date] || 0) + 1;
    });

    // Convert to array and fill missing dates
    const result: FrequencyData[] = [];
    const startDate = new Date(timeRange.start);
    const endDate = new Date(timeRange.end);
    const currentDate = new Date(startDate);

    while (currentDate <= endDate) {
      const dateStr = format(currentDate, 'yyyy-MM-dd');
      result.push({
        date: dateStr,
        count: grouped[dateStr] || 0,
      });
      currentDate.setDate(currentDate.getDate() + 1);
    }

    return result;
  }

  async getCorrelationData(
    eventTypeIds: string[],
    timeRange: TimeRange,
  ): Promise<CorrelationData[]> {
    const events = await StorageService.getEventsByTimeRange(
      timeRange.start,
      timeRange.end,
    );

    const correlations: CorrelationData[] = [];

    for (let i = 0; i < eventTypeIds.length; i++) {
      for (let j = i + 1; j < eventTypeIds.length; j++) {
        const type1 = eventTypeIds[i];
        const type2 = eventTypeIds[j];

        const events1 = events.filter(e => e.typeId === type1);
        const events2 = events.filter(e => e.typeId === type2);

        // Calculate correlation based on co-occurrence within time windows
        const correlation = this.calculateCorrelation(events1, events2);
        correlations.push({
          eventType1: type1,
          eventType2: type2,
          correlation,
        });
      }
    }

    return correlations;
  }

  private calculateCorrelation(
    events1: Event[],
    events2: Event[],
  ): number {
    if (events1.length === 0 || events2.length === 0) {
      return 0;
    }

    // Simple correlation: check if events occur within 1 hour of each other
    const windowMs = 60 * 60 * 1000; // 1 hour
    let coOccurrences = 0;
    let totalComparisons = 0;

    events1.forEach(e1 => {
      events2.forEach(e2 => {
        totalComparisons++;
        const timeDiff = Math.abs(e1.timestamp - e2.timestamp);
        if (timeDiff <= windowMs) {
          coOccurrences++;
        }
      });
    });

    return totalComparisons > 0 ? coOccurrences / totalComparisons : 0;
  }

  getTimeRange(timeFrame: string, customRange?: TimeRange): TimeRange {
    const now = Date.now();

    switch (timeFrame) {
      case 'day':
        return {
          start: startOfDay(new Date()).getTime(),
          end: endOfDay(new Date()).getTime(),
        };
      case 'week':
        return {
          start: startOfWeek(new Date()).getTime(),
          end: endOfWeek(new Date()).getTime(),
        };
      case 'month':
        return {
          start: startOfMonth(new Date()).getTime(),
          end: endOfMonth(new Date()).getTime(),
        };
      case 'custom':
        return customRange || {
          start: startOfDay(new Date()).getTime(),
          end: endOfDay(new Date()).getTime(),
        };
      default:
        return {
          start: startOfDay(new Date()).getTime(),
          end: endOfDay(new Date()).getTime(),
        };
    }
  }
}

export default new AnalyticsService();

