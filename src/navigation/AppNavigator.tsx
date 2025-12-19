import React, {useState} from 'react';
import {View, TouchableOpacity, StyleSheet} from 'react-native';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {NavigationContainer} from '@react-navigation/native';
import {StatusBar} from 'expo-status-bar';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import {theme} from '../design-system';
import {Text} from '../design-system';
import EventsScreen from '../screens/EventsScreen';
import GraphScreen from '../screens/GraphScreen';
import EditEventNoteModal from '../screens/EditEventNoteModal';

const Tab = createBottomTabNavigator();

const AppNavigator = () => {
  const [modalVisible, setModalVisible] = useState(false);

  return (
    <GestureHandlerRootView style={{flex: 1}}>
      <NavigationContainer>
        <StatusBar style="auto" />
        <Tab.Navigator
          tabBar={props => <CustomTabBar {...props} onPlusPress={() => setModalVisible(true)} />}
          screenOptions={{
            headerShown: false,
          }}>
          <Tab.Screen
            name="Events"
            component={EventsScreen}
            options={{
              tabBarLabel: 'Events',
            }}
          />
          <Tab.Screen
            name="Graph"
            component={GraphScreen}
            options={{
              tabBarLabel: 'Graph',
            }}
          />
        </Tab.Navigator>
        <EditEventNoteModal
          visible={modalVisible}
          mode="record"
          onClose={() => setModalVisible(false)}
          onNoteUpdated={() => {
            // Reload data in EventsScreen if needed
            setModalVisible(false);
          }}
        />
      </NavigationContainer>
    </GestureHandlerRootView>
  );
};

interface CustomTabBarProps {
  state: any;
  descriptors: any;
  navigation: any;
  onPlusPress: () => void;
}

const CustomTabBar: React.FC<CustomTabBarProps> = ({
  state,
  descriptors,
  navigation,
  onPlusPress,
}) => {
  return (
    <View style={styles.tabBar}>
      {state.routes.map((route: any, index: number) => {
        const {options} = descriptors[route.key];
        const label = options.tabBarLabel || route.name;
        const isFocused = state.index === index;

        const onPress = () => {
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });

          if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name);
          }
        };

        return (
          <TouchableOpacity
            key={route.key}
            accessibilityRole="button"
            accessibilityState={isFocused ? {selected: true} : {}}
            accessibilityLabel={options.tabBarAccessibilityLabel}
            testID={options.tabBarTestID}
            onPress={onPress}
            style={styles.tab}>
            <Text
              variant="label"
              color={isFocused ? 'primary' : 'textSecondary'}
              style={styles.tabLabel}>
              {label}
            </Text>
          </TouchableOpacity>
        );
      })}
      
      {/* Center Plus Button */}
      <TouchableOpacity
        style={styles.plusButton}
        onPress={onPlusPress}
        activeOpacity={0.8}>
        <View style={styles.plusIcon}>
          <Text variant="heading" style={styles.plusText}>+</Text>
        </View>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  tabBar: {
    flexDirection: 'row',
    height: 70,
    backgroundColor: theme.colors.surfaceElevated,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingBottom: theme.spacing.md,
    paddingTop: theme.spacing.sm,
    ...theme.shadows.md,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabLabel: {
    fontSize: theme.typography.fontSize.sm,
  },
  plusButton: {
    position: 'absolute',
    bottom: 20,
    left: '50%',
    marginLeft: -30,
    width: 60,
    height: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plusIcon: {
    width: 64,
    height: 64,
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

export default AppNavigator;

