import React, {useState, useEffect} from 'react';
import {View, StyleSheet, ScrollView, FlatList} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Card, Text, Button, theme} from '../design-system';

interface Event {
  id: string;
  name: string;
  timestamp: number;
  color: string;
}

const EventsScreen = () => {
  const [events, setEvents] = useState<Event[]>([]);

  useEffect(() => {
    // TODO: Load events from storage
    // For now, using mock data
    const mockEvents: Event[] = [
      {
        id: '1',
        name: 'Headache',
        timestamp: Date.now() - 3600000,
        color: theme.colors.eventColors[0],
      },
      {
        id: '2',
        name: 'Exercise',
        timestamp: Date.now() - 7200000,
        color: theme.colors.eventColors[1],
      },
    ];
    setEvents(mockEvents);
  }, []);

  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    return date.toLocaleDateString();
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text variant="heading">Events</Text>
        <Text variant="body" color="textSecondary">
          Your recorded events
        </Text>
      </View>

      <FlatList
        data={events}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.list}
        renderItem={({item}) => (
          <Card elevated padding="md" style={styles.eventCard}>
            <View style={styles.eventRow}>
              <View
                style={[styles.colorDot, {backgroundColor: item.color}]}
              />
              <View style={styles.eventContent}>
                <Text variant="body" bold>
                  {item.name}
                </Text>
                <Text variant="caption" color="textSecondary">
                  {formatTime(item.timestamp)}
                </Text>
              </View>
            </View>
          </Card>
        )}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text variant="body" color="textSecondary" style={styles.emptyText}>
              No events yet.{'\n'}Tap the + button to record your first event!
            </Text>
          </View>
        }
      />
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
  list: {
    padding: theme.spacing.md,
    paddingTop: 0,
  },
  eventCard: {
    marginBottom: theme.spacing.md,
  },
  eventRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  colorDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: theme.spacing.md,
  },
  eventContent: {
    flex: 1,
  },
  emptyState: {
    padding: theme.spacing.xxl,
    alignItems: 'center',
  },
  emptyText: {
    textAlign: 'center',
  },
});

export default EventsScreen;

