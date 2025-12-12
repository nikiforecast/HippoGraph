import React, {useState, useEffect} from 'react';
import {View, StyleSheet, Dimensions} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Card, Text, theme} from '../design-system';

const screenWidth = Dimensions.get('window').width;

interface DataPoint {
  date: string;
  count: number;
}

const GraphScreen = () => {
  const [data, setData] = useState<DataPoint[]>([]);

  useEffect(() => {
    // TODO: Load data from storage/analytics
    // Mock data for now
    const mockData: DataPoint[] = [
      {date: 'Mon', count: 3},
      {date: 'Tue', count: 5},
      {date: 'Wed', count: 2},
      {date: 'Thu', count: 4},
      {date: 'Fri', count: 6},
      {date: 'Sat', count: 3},
      {date: 'Sun', count: 1},
    ];
    setData(mockData);
  }, []);

  const maxCount = Math.max(...data.map(d => d.count), 1);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text variant="heading">Graph</Text>
        <Text variant="body" color="textSecondary">
          Event frequency over time
        </Text>
      </View>

      <Card elevated padding="lg" style={styles.chartCard}>
        {data.length > 0 ? (
          <View style={styles.chartContainer}>
            <View style={styles.chart}>
              {data.map((point, index) => {
                const height = (point.count / maxCount) * 200;
                return (
                  <View key={index} style={styles.barContainer}>
                    <View
                      style={[
                        styles.bar,
                        {
                          height: Math.max(height, 4),
                          backgroundColor: theme.colors.primary,
                        },
                      ]}
                    />
                    <Text variant="caption" style={styles.barLabel}>
                      {point.date}
                    </Text>
                    <Text variant="caption" style={styles.barValue}>
                      {point.count}
                    </Text>
                  </View>
                );
              })}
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
    </SafeAreaView>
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
  bar: {
    width: '80%',
    borderRadius: theme.borderRadius.sm,
    minHeight: 4,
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
  emptyState: {
    padding: theme.spacing.xxl,
    alignItems: 'center',
  },
  emptyText: {
    textAlign: 'center',
  },
});

export default GraphScreen;
