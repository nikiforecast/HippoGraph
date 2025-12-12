import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Dimensions,
  TouchableOpacity,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {LineChart} from 'react-native-chart-kit';
import StorageService from '../services/StorageService';
import AnalyticsService from '../services/AnalyticsService';
import {EventType, TimeFrame, FrequencyData, CorrelationData} from '../types';
import TimeFrameSelector from '../components/TimeFrameSelector';

const screenWidth = Dimensions.get('window').width;

const GraphScreen = () => {
  const [eventTypes, setEventTypes] = useState<EventType[]>([]);
  const [selectedEventType, setSelectedEventType] = useState<string | null>(
    null,
  );
  const [timeFrame, setTimeFrame] = useState<TimeFrame>('week');
  const [frequencyData, setFrequencyData] = useState<FrequencyData[]>([]);
  const [correlationData, setCorrelationData] = useState<CorrelationData[]>([]);

  useEffect(() => {
    loadEventTypes();
  }, []);

  useEffect(() => {
    if (eventTypes.length > 0 && !selectedEventType) {
      setSelectedEventType(eventTypes[0].id);
    }
  }, [eventTypes]);

  useEffect(() => {
    if (selectedEventType) {
      loadFrequencyData();
    }
    loadCorrelationData();
  }, [selectedEventType, timeFrame, eventTypes]);

  const loadEventTypes = async () => {
    const types = await StorageService.getEventTypes();
    setEventTypes(types);
  };

  const loadFrequencyData = async () => {
    if (!selectedEventType) return;

    const timeRange = AnalyticsService.getTimeRange(timeFrame);
    const data = await AnalyticsService.getFrequencyData(
      selectedEventType,
      timeRange,
    );
    setFrequencyData(data);
  };

  const loadCorrelationData = async () => {
    if (eventTypes.length < 2) return;

    const timeRange = AnalyticsService.getTimeRange(timeFrame);
    const typeIds = eventTypes.map(et => et.id);
    const correlations = await AnalyticsService.getCorrelationData(
      typeIds,
      timeRange,
    );
    setCorrelationData(correlations);
  };

  const getColorWithOpacity = (opacity = 1) => {
    const eventType = eventTypes.find(et => et.id === selectedEventType);
    const color = eventType?.color || '#4ECDC4';
    // Convert hex to rgba if needed
    if (color.startsWith('#')) {
      const hex = color.slice(1);
      const r = parseInt(hex.substring(0, 2), 16);
      const g = parseInt(hex.substring(2, 4), 16);
      const b = parseInt(hex.substring(4, 6), 16);
      return `rgba(${r}, ${g}, ${b}, ${opacity})`;
    }
    // If already rgba or rgb, try to convert
    if (color.startsWith('rgba')) {
      return color.replace(/[\d\.]+\)$/g, `${opacity})`);
    }
    if (color.startsWith('rgb')) {
      return color.replace('rgb', 'rgba').replace(')', `, ${opacity})`);
    }
    return `rgba(78, 205, 196, ${opacity})`; // default
  };

  const chartData = {
    labels: frequencyData.map(d => {
      const date = new Date(d.date);
      return date.getDate().toString();
    }),
    datasets: [
      {
        data: frequencyData.map(d => d.count),
        color: getColorWithOpacity,
        strokeWidth: 2,
      },
    ],
  };

  const chartConfig = {
    backgroundColor: '#ffffff',
    backgroundGradientFrom: '#ffffff',
    backgroundGradientTo: '#ffffff',
    decimalPlaces: 0,
    color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
    labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
    propsForDots: {
      r: 4,
      strokeWidth: 2,
      stroke: '#4ECDC4',
    },
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}>
        <Text style={styles.title}>Event Analytics</Text>

        <TimeFrameSelector
          selectedTimeFrame={timeFrame}
          onTimeFrameChange={setTimeFrame}
        />

        {eventTypes.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>
              No event types configured.{'\n'}
              Go to Configure to add events.
            </Text>
          </View>
        ) : (
          <>
            {/* Event Type Selector */}
            <View style={styles.eventTypeSelector}>
              <Text style={styles.sectionTitle}>Select Event Type</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.eventTypeScroll}>
                {eventTypes.map(eventType => (
                  <TouchableOpacity
                    key={eventType.id}
                    style={[
                      styles.eventTypeChip,
                      selectedEventType === eventType.id &&
                        styles.eventTypeChipSelected,
                      {borderColor: eventType.color},
                    ]}
                    onPress={() => setSelectedEventType(eventType.id)}>
                    <Text
                      style={[
                        styles.eventTypeChipText,
                        selectedEventType === eventType.id &&
                          styles.eventTypeChipTextSelected,
                      ]}>
                      {eventType.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* Frequency Chart */}
            {frequencyData.length > 0 && (
              <View style={styles.chartContainer}>
                <Text style={styles.sectionTitle}>Frequency</Text>
                <Text style={{marginTop: 20, color: '#666'}}>
                  Chart coming soon - {frequencyData.length} data points loaded
                </Text>
                {/* Temporarily disabled - compatibility issue with react-native-reanimated */}
                {/* <LineChart
                  data={chartData}
                  width={screenWidth - 40}
                  height={220}
                  chartConfig={chartConfig}
                  bezier={true}
                  style={styles.chart}
                /> */}
              </View>
            )}

            {/* Correlation Section */}
            {correlationData.length > 0 && (
              <View style={styles.correlationSection}>
                <Text style={styles.sectionTitle}>Correlations</Text>
                {correlationData.map((corr, index) => {
                  const type1 = eventTypes.find(et => et.id === corr.eventType1);
                  const type2 = eventTypes.find(et => et.id === corr.eventType2);
                  return (
                    <View key={index} style={styles.correlationItem}>
                      <View style={styles.correlationHeader}>
                        <View style={styles.correlationTypes}>
                          <View
                            style={[
                              styles.correlationColorDot,
                              {backgroundColor: type1?.color || '#999'},
                            ]}
                          />
                          <Text style={styles.correlationText}>
                            {type1?.name} ↔ {type2?.name}
                          </Text>
                        </View>
                        <Text style={styles.correlationValue}>
                          {(corr.correlation * 100).toFixed(1)}%
                        </Text>
                      </View>
                      <View style={styles.correlationBar}>
                        <View
                          style={[
                            styles.correlationBarFill,
                            {
                              width: `${corr.correlation * 100}%`,
                              backgroundColor: type1?.color || '#999',
                            },
                          ]}
                        />
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 24,
  },
  emptyState: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
    textAlign: 'center',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  eventTypeSelector: {
    marginBottom: 24,
  },
  eventTypeScroll: {
    marginHorizontal: -20,
    paddingHorizontal: 20,
  },
  eventTypeChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#ddd',
    marginRight: 8,
    backgroundColor: '#fff',
  },
  eventTypeChipSelected: {
    backgroundColor: '#f0f0f0',
  },
  eventTypeChipText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
  },
  eventTypeChipTextSelected: {
    fontWeight: '700',
  },
  chartContainer: {
    marginBottom: 32,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  chart: {
    marginVertical: 8,
    borderRadius: 16,
  },
  correlationSection: {
    marginTop: 8,
  },
  correlationItem: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 8,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  correlationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  correlationTypes: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  correlationColorDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 8,
  },
  correlationText: {
    fontSize: 14,
    color: '#333',
    flex: 1,
  },
  correlationValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  correlationBar: {
    height: 6,
    backgroundColor: '#e0e0e0',
    borderRadius: 3,
    overflow: 'hidden',
  },
  correlationBarFill: {
    height: '100%',
    borderRadius: 3,
  },
});

export default GraphScreen;

