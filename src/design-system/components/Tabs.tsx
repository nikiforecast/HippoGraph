import React, {useEffect, useRef, useState} from 'react';
import {View, TouchableOpacity, StyleSheet, ViewStyle, Animated, LayoutChangeEvent, Easing} from 'react-native';
import {theme} from '../theme';
import {Text} from './Text';

export interface Tab {
  key: string;
  label: string;
}

export interface TabsProps {
  tabs: Tab[];
  activeTab: string;
  onTabChange: (tabKey: string) => void;
  style?: ViewStyle;
}

/**
 * Tabs - A horizontal tab navigation component
 * 
 * Features:
 * - Smooth active state
 * - Customizable tabs
 * - Accessible
 */
export const Tabs: React.FC<TabsProps> = ({
  tabs,
  activeTab,
  onTabChange,
  style,
}) => {
  const activeIndex = tabs.findIndex(tab => tab.key === activeTab);
  const slideAnim = useRef(new Animated.Value(0)).current;
  const [tabLayouts, setTabLayouts] = useState<{x: number; width: number}[]>([]);
  const prevIndexRef = useRef<number | null>(null);

  useEffect(() => {
    if (tabLayouts.length > 0 && activeIndex >= 0) {
      const targetPosition = tabLayouts[activeIndex].x;
      
      // If this is the first render, set position without animation
      if (prevIndexRef.current === null) {
        slideAnim.setValue(targetPosition);
        prevIndexRef.current = activeIndex;
      } else if (prevIndexRef.current !== activeIndex) {
        // Animate to new position
        Animated.timing(slideAnim, {
          toValue: targetPosition,
          duration: 300,
          easing: Easing.bezier(0.25, 0.1, 0.25, 1),
          useNativeDriver: false,
        }).start();
        prevIndexRef.current = activeIndex;
      }
    }
  }, [activeIndex, tabLayouts, slideAnim]);

  const handleTabLayout = (index: number, event: LayoutChangeEvent) => {
    const {x, width} = event.nativeEvent.layout;
    setTabLayouts(prev => {
      const newLayouts = [...prev];
      newLayouts[index] = {x, width};
      return newLayouts;
    });
  };

  const indicatorWidth = tabLayouts[activeIndex]?.width || 0;

  return (
    <View style={[styles.container, style]}>
      {tabLayouts.length > 0 && (
        <Animated.View
          style={[
            styles.activeIndicator,
            {
              width: indicatorWidth,
              transform: [{translateX: slideAnim}],
            },
          ]}
        />
      )}
      {tabs.map((tab, index) => {
        const isActive = tab.key === activeTab;
        return (
          <TouchableOpacity
            key={tab.key}
            style={styles.tab}
            onPress={() => onTabChange(tab.key)}
            onLayout={(event) => handleTabLayout(index, event)}
            activeOpacity={0.7}>
            <Text
              variant="label"
              style={[
                styles.tabText,
                isActive && styles.tabTextActive,
              ]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: theme.colors.surfaceElevated,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.xs,
    position: 'relative',
  },
  activeIndicator: {
    position: 'absolute',
    top: theme.spacing.xs,
    bottom: theme.spacing.xs,
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.md,
    zIndex: 0,
  },
  tab: {
    flex: 1,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
    zIndex: 1,
  },
  tabText: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.fontSize.sm,
    fontWeight: theme.typography.fontWeight.medium,
  },
  tabTextActive: {
    color: '#FFFFFF',
    fontWeight: theme.typography.fontWeight.semibold,
  },
});

