import React, {useEffect, useLayoutEffect, useRef, useState} from 'react';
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
  const [containerWidth, setContainerWidth] = useState<number>(0);
  const prevIndexRef = useRef<number | null>(null);

  // Calculate position immediately based on activeIndex and container width
  // Since tabs use flex: 1, they're equal width
  const tabWidth = containerWidth > 0 ? containerWidth / tabs.length : 0;
  const targetPosition = activeIndex >= 0 ? activeIndex * tabWidth : 0;

  // Immediately update indicator position when activeTab changes
  useLayoutEffect(() => {
    if (activeIndex >= 0 && containerWidth > 0) {
      const newPosition = activeIndex * tabWidth;
      
      if (prevIndexRef.current === null) {
        // First render - set without animation
        slideAnim.setValue(newPosition);
        prevIndexRef.current = activeIndex;
      } else if (prevIndexRef.current !== activeIndex) {
        // Tab changed - animate immediately on native thread
        slideAnim.stopAnimation();
        Animated.timing(slideAnim, {
          toValue: newPosition,
          duration: 200,
          easing: Easing.bezier(0.25, 0.1, 0.25, 1),
          useNativeDriver: true,
        }).start();
        prevIndexRef.current = activeIndex;
      }
    }
  }, [activeIndex, containerWidth, tabWidth, slideAnim]);

  const handleContainerLayout = (event: LayoutChangeEvent) => {
    const {width} = event.nativeEvent.layout;
    if (width > 0 && width !== containerWidth) {
      setContainerWidth(width);
    }
  };

  return (
    <View 
      style={[styles.container, style]}
      onLayout={handleContainerLayout}>
      {containerWidth > 0 && (
        <Animated.View
          style={[
            styles.activeIndicator,
            {
              width: tabWidth,
              transform: [{translateX: slideAnim}],
            },
          ]}
        />
      )}
      {tabs.map((tab, index) => {
        const isActive = tab.key === activeTab;
        return (
          <TouchableOpacity
            key={`tab-${tab.key}`}
            style={styles.tab}
            onPress={() => {
              onTabChange(tab.key);
            }}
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

