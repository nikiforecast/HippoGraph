import React, {useState, useRef, useEffect} from 'react';
import {View, TouchableOpacity, StyleSheet, Animated} from 'react-native';
import {StatusBar} from 'expo-status-bar';
import * as Haptics from 'expo-haptics';
import {Ionicons} from '@expo/vector-icons';
import LottieView from 'lottie-react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import {theme} from '../design-system';
import {Text} from '../design-system';
import EventsScreen from '../screens/EventsScreen';
import GraphScreen from '../screens/GraphScreen';
import SettingsScreen from '../screens/SettingsScreen';
import EditEventNoteModal from '../screens/EditEventNoteModal';
import CreateEventTypeModal from '../screens/CreateEventTypeModal';

type Screen = 'events' | 'graph' | 'settings';

const SimpleNavigator = () => {
  const [currentScreen, setCurrentScreen] = useState<Screen>('events');
  const [modalVisible, setModalVisible] = useState(false);
  const [eventsRefreshKey, setEventsRefreshKey] = useState(0);
  const [graphRefreshKey, setGraphRefreshKey] = useState(0);
  const [createTypeModalVisible, setCreateTypeModalVisible] = useState(false);
  const [playReverseAnimation, setPlayReverseAnimation] = useState(false);
  const insets = useSafeAreaInsets();
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const eventsLottieRef = useRef<LottieView>(null);
  const graphLottieRef = useRef<LottieView>(null);

  useEffect(() => {
    if (currentScreen === 'events' && eventsLottieRef.current) {
      eventsLottieRef.current.play();
    }
    if (currentScreen === 'graph' && graphLottieRef.current) {
      graphLottieRef.current.play();
    }
  }, [currentScreen]);

  const handlePlusPress = () => {
    // Haptic feedback
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    
    // Scale animation
    Animated.sequence([
      Animated.spring(scaleAnim, {
        toValue: 0.85,
        useNativeDriver: true,
        speed: 50,
        bounciness: 8,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        useNativeDriver: true,
        speed: 20,
        bounciness: 10,
      }),
    ]).start();
    
    setModalVisible(true);
  };

  const handleEventRecorded = () => {
    setEventsRefreshKey(prev => prev + 1);
    setGraphRefreshKey(prev => prev + 1);
    setModalVisible(false);
  };

  const handleEventTypeCreated = () => {
    setEventsRefreshKey(prev => prev + 1);
    setCreateTypeModalVisible(false);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar style="light" />
      <View style={styles.content}>
        {currentScreen === 'events' && (
          <EventsScreen 
            key={`events-${eventsRefreshKey}`} 
            onOpenSettings={() => setCurrentScreen('settings')}
            playReverseAnimation={playReverseAnimation}
            onReverseAnimationComplete={() => setPlayReverseAnimation(false)}
          />
        )}
        {currentScreen === 'graph' && <GraphScreen key={`graph-${graphRefreshKey}`} />}
        {currentScreen === 'settings' && (
          <SettingsScreen 
            onBack={() => {
              setPlayReverseAnimation(true);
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
            {paddingBottom: insets.bottom + theme.spacing.sm},
          ]}>
          <View style={styles.tabBar}>
            <TouchableOpacity
              style={styles.tab}
              onPress={() => setCurrentScreen('events')}
              activeOpacity={0.7}>
              <LottieView
                ref={eventsLottieRef}
                source={require('../../assets/animations/events.json')}
                style={styles.lottieIcon}
                loop={false}
                autoPlay={currentScreen === 'events'}
                colorFilters={[
                  {
                    keypath: '*',
                    color: currentScreen === 'events' ? theme.colors.primary : theme.colors.textSecondary,
                  },
                ]}
              />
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
              onPress={handlePlusPress}
              activeOpacity={1}>
              <Animated.View 
                style={[
                  styles.plusIcon,
                  {transform: [{scale: scaleAnim}]}
                ]}>
                <Text variant="heading" style={styles.plusText}>+</Text>
              </Animated.View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.tab}
              onPress={() => setCurrentScreen('graph')}
              activeOpacity={0.7}>
              <LottieView
                ref={graphLottieRef}
                source={require('../../assets/animations/graph.json')}
                style={styles.lottieIcon}
                loop={false}
                autoPlay={currentScreen === 'graph'}
                colorFilters={[
                  {
                    keypath: '*',
                    color: currentScreen === 'graph' ? theme.colors.primary : theme.colors.textSecondary,
                  },
                ]}
              />
              <Text
                variant="label"
                color={currentScreen === 'graph' ? 'primary' : 'textSecondary'}
                style={styles.tabLabel}>
                HippoGraphs
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      <EditEventNoteModal
        visible={modalVisible && !createTypeModalVisible}
        mode="record"
        onClose={() => setModalVisible(false)}
        onNoteUpdated={handleEventRecorded}
        onRequestCreateType={() => {
          setModalVisible(false);
          setCurrentScreen('settings');
        }}
      />

      <CreateEventTypeModal
        visible={createTypeModalVisible}
        onClose={() => setCreateTypeModalVisible(false)}
        onEventTypeCreated={handleEventTypeCreated}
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
    paddingTop: theme.spacing.md,
    ...theme.shadows.md,
  },
  tabBar: {
    flexDirection: 'row',
    height: 60,
    alignItems: 'center',
    justifyContent: 'space-around',
    position: 'relative',
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    gap: 4,
  },
  tabLabel: {
    fontSize: theme.typography.fontSize.xs,
  },
  lottieIcon: {
    width: 24,
    height: 24,
  },
  plusButton: {
    position: 'absolute',
    bottom: 4, // Positioned above tab bar
    left: '50%',
    marginLeft: -40, // Half of width (80/2)
    width: 80,
    height: 80,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  plusIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadows.lg,
  },
  plusText: {
    color: '#FFFFFF',
    fontSize: 48,
    lineHeight: 48,
    fontWeight: '300',
  },
});

export default SimpleNavigator;

