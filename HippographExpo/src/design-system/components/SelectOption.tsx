import React from 'react';
import {TouchableOpacity, StyleSheet, View} from 'react-native';
import {Text, theme} from '../index';

export interface SelectOptionProps {
  label: string;
  emoji?: string;
  selected?: boolean;
  onPress: () => void;
  showCheckmark?: boolean;
}

export const SelectOption: React.FC<SelectOptionProps> = ({
  label,
  emoji,
  selected = false,
  onPress,
  showCheckmark = true,
}) => {
  return (
    <TouchableOpacity
      style={styles.option}
      onPress={onPress}
      activeOpacity={0.7}>
      <View style={[
        styles.optionBorder,
        selected && styles.optionBorderSelected,
      ]}>
        <View style={styles.optionContent}>
          {emoji && (
            <Text style={styles.optionEmoji}>{emoji}</Text>
          )}
          <Text 
            style={[
              styles.optionText,
              selected && styles.optionTextSelected,
            ]}>
            {label}
          </Text>
        </View>
        <View style={styles.checkmarkContainer}>
          {selected && showCheckmark && (
            <Text style={styles.checkmark}>✓</Text>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  option: {
    width: '100%',
  },
  optionBorder: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  optionBorderSelected: {
    borderColor: theme.colors.primary,
  },
  optionContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  optionEmoji: {
    fontSize: theme.typography.fontSize.md,
    lineHeight: theme.typography.fontSize.md * 1.2,
  },
  optionText: {
    flex: 1,
    fontSize: theme.typography.fontSize.md,
    color: theme.colors.text,
  },
  optionTextSelected: {
    fontWeight: theme.typography.fontWeight.semibold,
  },
  checkmarkContainer: {
    width: 18,
    alignItems: 'flex-end',
  },
  checkmark: {
    fontSize: 18,
    color: theme.colors.primary,
    fontWeight: theme.typography.fontWeight.bold,
  },
});

