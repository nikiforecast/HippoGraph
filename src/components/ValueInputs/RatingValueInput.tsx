import React, {useRef} from 'react';
import {View, StyleSheet, TextInput, TouchableOpacity, Animated} from 'react-native';
import {Text} from '../../design-system';
import {ValueConfig, RatingSubType} from '../../types';
import {theme} from '../../design-system';
import * as Haptics from 'expo-haptics';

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
    return (
      <TextInput
        style={styles.valueInput}
        value={currentValue}
        onChangeText={(text) => {
          // Only allow numbers 1-10
          const num = parseInt(text);
          if (text === '' || (num >= 1 && num <= 10)) {
            onValueChange(text);
          }
        }}
        placeholder="Enter rating (1-10)..."
        placeholderTextColor={theme.colors.textTertiary}
        keyboardType="numeric"
        maxLength={2}
        returnKeyType="done"
      />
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
});

