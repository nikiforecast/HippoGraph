import React, {useRef, useState, useCallback} from 'react';
import {View, StyleSheet, TextInput, TouchableOpacity, Animated} from 'react-native';
import {GestureDetector, Gesture, GestureHandlerRootView} from 'react-native-gesture-handler';
import {Text} from '../../design-system';
import {ValueConfig, RatingSubType} from '../../types';
import {theme} from '../../design-system';
import * as Haptics from 'expo-haptics';
import {runOnJS} from 'react-native-reanimated';

interface RatingValueInputProps {
  config: ValueConfig;
  ratingSubType: RatingSubType;
  currentValue: string;
  onValueChange: (value: string) => void;
}

export const RatingValueInput: React.FC<RatingValueInputProps> = ({
  config,
  ratingSubType,
  currentValue,
  onValueChange,
}) => {
  const starScalesRef = useRef<Animated.Value[]>([]);
  
  const getStarScales = () => {
    if (starScalesRef.current.length === 0) {
      starScalesRef.current = [1, 2, 3, 4, 5].map(() => new Animated.Value(1));
    }
    return starScalesRef.current;
  };

  if (ratingSubType === 'stars') {
    const selectedRating = currentValue ? parseInt(currentValue) : 0;
    const starScales = getStarScales();
    
    const animateStar = (index: number) => {
      Animated.sequence([
        Animated.timing(starScales[index], {
          toValue: 1.3,
          duration: 100,
          useNativeDriver: true,
        }),
        Animated.timing(starScales[index], {
          toValue: 1,
          duration: 100,
          useNativeDriver: true,
        }),
      ]).start();
    };
    
    return (
      <View style={styles.starRatingContainer}>
        {[1, 2, 3, 4, 5].map((star, index) => {
          const isSelected = star <= selectedRating;
          return (
            <TouchableOpacity
              key={star}
              onPress={() => {
                onValueChange(star.toString());
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                animateStar(index);
              }}
              activeOpacity={0.7}>
              <Animated.Text 
                style={[
                  styles.star,
                  isSelected ? styles.starFilled : styles.starOutline,
                  { transform: [{ scale: starScales[index] }] }
                ]}>
                {isSelected ? '★' : '☆'}
              </Animated.Text>
            </TouchableOpacity>
          );
        })}
      </View>
    );
  } else if (ratingSubType === 'numbers') {
    const sliderRef = useRef<View>(null);
    const [sliderLayout, setSliderLayout] = useState({x: 0, width: 0});
    const lastHapticValue = useRef<number | null>(null);
    
    const currentRating = currentValue ? parseInt(currentValue) : 1;
    const minValue = 1;
    const maxValue = 10;
    
    const updateValue = useCallback((x: number) => {
      if (sliderLayout.width === 0) return;
      const ratio = Math.max(0, Math.min(1, x / sliderLayout.width));
      const value = Math.round(minValue + ratio * (maxValue - minValue));
      const clampedValue = Math.max(minValue, Math.min(maxValue, value));
      
      // Provide haptic feedback when crossing number intervals
      if (lastHapticValue.current !== null && lastHapticValue.current !== clampedValue) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
      lastHapticValue.current = clampedValue;
      onValueChange(clampedValue.toString());
    }, [sliderLayout.width, minValue, maxValue, onValueChange]);
    
    const handleSliderLayout = (event: any) => {
      const {x, width} = event.nativeEvent.layout;
      setSliderLayout({x, width});
    };
    
    const triggerHaptic = useCallback(() => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }, []);
    
    const triggerHapticMedium = useCallback(() => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }, []);
    
    const resetHaptic = useCallback(() => {
      lastHapticValue.current = null;
    }, []);
    
    const panGesture = Gesture.Pan()
      .minDistance(0) // Allow immediate response without movement threshold
      .onStart((event) => {
        runOnJS(updateValue)(event.x);
        runOnJS(triggerHaptic)();
      })
      .onUpdate((event) => {
        runOnJS(updateValue)(event.x);
      })
      .onEnd((event) => {
        // If it was a tap (minimal movement), use medium haptic
        if (Math.abs(event.translationX) < 5 && Math.abs(event.translationY) < 5) {
          runOnJS(triggerHapticMedium)();
        }
        runOnJS(resetHaptic)();
      });
    
    const sliderPosition = sliderLayout.width > 0 
      ? ((currentRating - minValue) / (maxValue - minValue)) * sliderLayout.width 
      : 0;
    
    // Calculate positions for increment markers (1-9, excluding 10)
    const incrementMarkers = [];
    if (sliderLayout.width > 0) {
      for (let i = minValue; i < maxValue; i++) {
        const position = ((i - minValue) / (maxValue - minValue)) * sliderLayout.width;
        incrementMarkers.push(
          <View
            key={i}
            style={[
              styles.sliderIncrementMarker,
              {left: position - 1}
            ]}
          />
        );
      }
    }
    
    return (
      <GestureHandlerRootView style={styles.sliderContainer}>
        <View style={styles.sliderLabels}>
          <Text variant="caption" color="textSecondary">1</Text>
          <Text variant="caption" color="textSecondary">10</Text>
        </View>
        <GestureDetector gesture={panGesture}>
          <View
            ref={sliderRef}
            style={styles.sliderTrack}
            onLayout={handleSliderLayout}>
            <View style={styles.sliderTrackBackground} />
            {incrementMarkers}
            <View 
              style={[
                styles.sliderTrackFill,
                {width: sliderPosition}
              ]} 
            />
            <View 
              style={[
                styles.sliderThumb,
                {left: Math.max(0, Math.min(sliderLayout.width - 32, sliderPosition - 16))}
              ]}
            />
          </View>
        </GestureDetector>
        <View style={styles.sliderValueContainer}>
          <Text variant="body" bold style={styles.sliderValue}>
            {currentRating}
          </Text>
        </View>
      </GestureHandlerRootView>
    );
  } else if (ratingSubType === 'levels') {
    const levels = ['Very low', 'Low', 'Medium', 'High', 'Very high'];
    return (
      <View style={styles.ratingSelector}>
        {levels.map(level => (
          <TouchableOpacity
            key={level}
            style={[
              styles.ratingOption,
              currentValue === level && styles.ratingOptionSelected,
            ]}
            onPress={() => onValueChange(level)}>
            <Text 
              style={[
                styles.ratingOptionText,
                currentValue === level && styles.ratingOptionTextSelected,
              ]}>
              {level}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    );
  }
  
  return null;
};

const styles = StyleSheet.create({
  starRatingContainer: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.spacing.sm,
    paddingTop: theme.spacing.md,
  },
  star: {
    fontSize: 40,
    lineHeight: 48,
  },
  starFilled: {
    color: theme.colors.primary,
  },
  starOutline: {
    color: theme.colors.primary,
    fontWeight: '300' as const,
  },
  valueInput: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    fontSize: theme.typography.fontSize.md,
    color: theme.colors.text,
    backgroundColor: theme.colors.surface,
    minHeight: 52,
  },
  ratingSelector: {
    flexDirection: 'column',
    gap: theme.spacing.sm,
  },
  ratingOption: {
    width: '100%',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    alignItems: 'center',
  },
  ratingOptionSelected: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  ratingOptionText: {
    fontSize: theme.typography.fontSize.md,
    color: theme.colors.text,
    textAlign: 'center',
  },
  ratingOptionTextSelected: {
    color: '#FFFFFF',
    fontWeight: theme.typography.fontWeight.semibold,
  },
  sliderContainer: {
    width: '100%',
    paddingVertical: theme.spacing.md,
  },
  sliderLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.sm,
  },
  sliderTrack: {
    width: '100%',
    height: 40,
    justifyContent: 'center',
    position: 'relative',
  },
  sliderTrackTouchable: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    position: 'relative',
  },
  sliderTrackBackground: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 8,
    backgroundColor: theme.colors.border,
    borderRadius: 4,
    top: 16,
  },
  sliderTrackFill: {
    position: 'absolute',
    left: 0,
    height: 8,
    backgroundColor: theme.colors.primary,
    borderRadius: 4,
    top: 16,
  },
  sliderIncrementMarker: {
    position: 'absolute',
    width: 2,
    height: 12,
    backgroundColor: theme.colors.surface,
    top: 14,
    borderRadius: 1,
  },
  sliderThumb: {
    position: 'absolute',
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: theme.colors.primary,
    top: 4,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  sliderValueContainer: {
    alignItems: 'center',
    marginTop: theme.spacing.sm,
    minHeight: 40,
    justifyContent: 'center',
  },
  sliderValue: {
    fontSize: 32,
    color: theme.colors.text,
    lineHeight: 40,
  },
});

