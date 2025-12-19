import React from 'react';
import {View, StyleSheet, TextInput, TouchableOpacity} from 'react-native';
import {Text} from '../../design-system';
import {ValueConfig, CustomValueSelectionType} from '../../types';
import {theme} from '../../design-system';
import * as Haptics from 'expo-haptics';

interface CustomValueInputProps {
  config: ValueConfig;
  customConfig: NonNullable<ValueConfig['customValueConfig']>;
  currentValue: string;
  onValueChange: (value: string) => void;
  label?: string;
}

export const CustomValueInput: React.FC<CustomValueInputProps> = ({
  config,
  customConfig,
  currentValue,
  onValueChange,
  label,
}) => {
  const selectionType = customConfig.selectionType;
  
  // Handle single/multi select with options
  if (selectionType === 'single' || selectionType === 'multi') {
    const selectedValues = selectionType === 'multi' && currentValue
      ? (typeof currentValue === 'string' ? currentValue.split(',') : currentValue)
      : [];
    
    return (
      <View style={styles.customValueSelector}>
        {customConfig.options?.map(option => {
          const isSelected = selectionType === 'multi'
            ? selectedValues.includes(option.id)
            : currentValue === option.id;
          
          return (
            <TouchableOpacity
              key={option.id}
              style={[
                styles.customValueOption,
                isSelected && styles.customValueOptionSelected,
              ]}
              onPress={() => {
                if (selectionType === 'multi') {
                  // Multi-select: toggle option
                  const newSelected = isSelected
                    ? selectedValues.filter(id => id !== option.id)
                    : [...selectedValues, option.id];
                  onValueChange(newSelected.join(','));
                } else {
                  // Single select: set option
                  onValueChange(option.id);
                }
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              }}>
              <Text 
                style={[
                  styles.customValueOptionText,
                  isSelected && styles.customValueOptionTextSelected,
                ]}>
                {option.label}
              </Text>
              {selectionType === 'multi' && isSelected && (
                <Text style={styles.customValueCheckmark}>✓</Text>
              )}
            </TouchableOpacity>
          );
        })}
      </View>
    );
  }
  
  // Handle number/text input
  return (
    <TextInput
      style={styles.valueInput}
      value={currentValue}
      onChangeText={onValueChange}
      placeholder={`Enter ${label?.toLowerCase() || config.label?.toLowerCase() || 'value'}...`}
      placeholderTextColor={theme.colors.textTertiary}
      keyboardType={selectionType === 'number' ? 'numeric' : 'default'}
      returnKeyType="done"
    />
  );
};

const styles = StyleSheet.create({
  customValueSelector: {
    flexDirection: 'column',
    gap: theme.spacing.sm,
  },
  customValueOption: {
    width: '100%',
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
  customValueOptionSelected: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  customValueOptionText: {
    fontSize: theme.typography.fontSize.md,
    color: theme.colors.text,
  },
  customValueOptionTextSelected: {
    color: '#FFFFFF',
    fontWeight: theme.typography.fontWeight.semibold,
  },
  customValueCheckmark: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: theme.typography.fontWeight.bold,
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
});

