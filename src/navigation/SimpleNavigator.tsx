import React, {useState} from 'react';
import {View, TouchableOpacity, StyleSheet} from 'react-native';
import {StatusBar} from 'expo-status-bar';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import {theme} from '../design-system';
import {Text} from '../design-system';
import EventsScreen from '../screens/EventsScreen';
import GraphScreen from '../screens/GraphScreen';
import SettingsScreen from '../screens/SettingsScreen';
import RecordEventModal from '../screens/RecordEventModal';

type Screen = 'events' | 'graph' | 'settings';

const SimpleNavigator = () => {
  const [currentScreen, setCurrentScreen] = useState<Screen>('events');
  const [modalVisible, setModalVisible] = useState(false);
  const [eventsRefreshKey, setEventsRefreshKey] = useState(0);
  const insets = useSafeAreaInsets();

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <StatusBar style="light" />
      <View style={styles.content}>
        {currentScreen === 'events' && (
          <EventsScreen 
            key={`events-${eventsRefreshKey}`} 
            onOpenSettings={() => setCurrentScreen('settings')}
          />
        )}
        {currentScreen === 'graph' && <GraphScreen />}
        {currentScreen === 'settings' && (
          <SettingsScreen 
            onBack={() => {
              setCurrentScreen('events');
              setEventsRefreshKey(prev => prev + 1);
            }} 
          />
        )}
      </View>

      {/* Custom Tab Bar - Hidden when in settings */}
      {currentScreen !== 'settings' && (
        <View
          style={[
            styles.tabBarContainer,
            {paddingBottom: Math.max(insets.bottom, theme.spacing.md)},
          ]}>
          <View style={styles.tabBar}>
            <TouchableOpacity
              style={styles.tab}
              onPress={() => setCurrentScreen('events')}
              activeOpacity={0.7}>
              <Text
                variant="label"
                color={currentScreen === 'events' ? 'primary' : 'textSecondary'}
                style={styles.tabLabel}>
                Events
              </Text>
            </TouchableOpacity>

            {/* Center Plus Button */}
            <TouchableOpacity
              style={styles.plusButton}
              onPress={() => setModalVisible(true)}
              activeOpacity={0.8}>
              <View style={styles.plusIcon}>
                <Text variant="heading" style={styles.plusText}>+</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.tab}
              onPress={() => setCurrentScreen('graph')}
              activeOpacity={0.7}>
              <Text
                variant="label"
                color={currentScreen === 'graph' ? 'primary' : 'textSecondary'}
                style={styles.tabLabel}>
                Graph
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      <RecordEventModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        onEventRecorded={() => {
          // Refresh events screen
          setEventsRefreshKey(prev => prev + 1);
        }}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.surface,
  },
  content: {
    flex: 1,
  },
  tabBarContainer: {
    backgroundColor: theme.colors.surfaceElevated,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingTop: theme.spacing.sm,
    ...theme.shadows.md,
  },
  tabBar: {
    flexDirection: 'row',
    height: 56,
    alignItems: 'center',
    justifyContent: 'space-around',
    position: 'relative',
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
  },
  tabLabel: {
    fontSize: theme.typography.fontSize.sm,
  },
  plusButton: {
    position: 'absolute',
    bottom: -8, // Half extends below tab bar
    left: '50%',
    marginLeft: -30,
    width: 60,
    height: 60,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  plusIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadows.lg,
  },
  plusText: {
    color: '#FFFFFF',
    fontSize: theme.typography.fontSize.xxxl,
    lineHeight: theme.typography.fontSize.xxxl,
    marginTop: -4,
  },
});

export default SimpleNavigator;

