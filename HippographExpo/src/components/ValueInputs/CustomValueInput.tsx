import React from 'react';
import {View, StyleSheet, TextInput} from 'react-native';
import {SelectOption} from '../../design-system';
import {ValueConfig, CustomValueSelectionType} from '../../types';
import {theme} from '../../design-system';
import * as Haptics from 'expo-haptics';

interface CustomValueInputProps {
  config: ValueConfig;
  customConfig: NonNullable<ValueConfig['customValueConfig']>;
  currentValue: string;
  onValueChange: (value: string) => void;
  label?: string;
  onSelect?: () => void; // Callback for when a single select option is selected
}

export const CustomValueInput: React.FC<CustomValueInputProps> = ({
  config,
  customConfig,
  currentValue,
  onValueChange,
  label,
  onSelect,
}) => {
  const selectionType = customConfig.selectionType;
  
  // Handle single/multi select with options
  if (selectionType === 'single' || selectionType === 'multi') {
    // Parse selected values for multi-select: split by comma and filter out empty strings
    const selectedValues = selectionType === 'multi' && currentValue
      ? (typeof currentValue === 'string' 
          ? currentValue.split(',').map(id => id.trim()).filter(id => id.length > 0)
          : currentValue)
      : [];
    
    return (
      <View style={styles.customValueSelector}>
        {customConfig.options?.map(option => {
          const isSelected = selectionType === 'multi'
            ? selectedValues.includes(option.id)
            : currentValue === option.id;
          
          return (
            <SelectOption
              key={option.id}
              label={option.label}
              emoji={option.emoji}
              selected={isSelected}
              onPress={() => {
                if (selectionType === 'multi') {
                  // Multi-select: toggle option
                  const newSelected = isSelected
                    ? selectedValues.filter(id => id !== option.id)
                    : [...selectedValues, option.id];
                  // Join with comma and ensure no empty strings
                  const newValue = newSelected.filter(id => id.length > 0).join(',');
                  onValueChange(newValue);
                } else {
                  // Single select: set option and trigger onSelect callback
                  onValueChange(option.id);
                  if (onSelect) {
                    // Small delay to ensure state is updated
                    setTimeout(() => {
                      onSelect();
                    }, 50);
                  }
                }
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              }}
            />
          );
        })}
      </View>
    );
  }
  
  // Handle number/text input
  return (
    <TextInput
      style={[
        styles.valueInput,
        selectionType === 'text' && styles.textInputMultiline,
      ]}
      value={currentValue}
      onChangeText={onValueChange}
      placeholder={`Enter ${label?.toLowerCase() || config.label?.toLowerCase() || 'value'}...`}
      placeholderTextColor={theme.colors.textTertiary}
      keyboardType={selectionType === 'number' ? 'numeric' : 'default'}
      returnKeyType="done"
      multiline={selectionType === 'text'}
      numberOfLines={selectionType === 'text' ? 4 : undefined}
      textAlignVertical={selectionType === 'text' ? 'top' : 'center'}
    />
  );
};

const styles = StyleSheet.create({
  customValueSelector: {
    flexDirection: 'column',
    gap: theme.spacing.sm,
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
  textInputMultiline: {
    minHeight: 100,
  },
});

