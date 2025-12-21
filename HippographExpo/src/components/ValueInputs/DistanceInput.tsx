import React, {useState, useEffect} from 'react';
import {View, StyleSheet, TextInput, Text} from 'react-native';
import {theme} from '../../design-system';

interface DistanceInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  style?: any;
  allowDecimals?: boolean; // Allow decimal input (default: true)
  decimalPlaces?: number; // Number of decimal places (default: 2)
  unitSuffix?: string; // Unit suffix to display after the value (e.g., "kg", "km")
  disabled?: boolean; // Disable the input (default: false)
  displayValue?: string; // Formatted display value (for pace mm:ss format)
}

export const DistanceInput: React.FC<DistanceInputProps> = ({
  value,
  onChange,
  placeholder = '0.00',
  style,
  allowDecimals = true,
  decimalPlaces = 2,
  unitSuffix = '',
  disabled = false,
  displayValue,
}) => {
  const [numericValue, setNumericValue] = useState(value || '');

  // Sync numeric value with value prop
  useEffect(() => {
    if (!value || value === '') {
      setNumericValue('');
    } else {
      setNumericValue(value);
    }
  }, [value]);

  const handleChange = (text: string) => {
    // Allow digits, optionally single decimal point
    const regex = allowDecimals ? /[^0-9.]/g : /[^0-9]/g;
    let cleaned = text.replace(regex, '');
    
    if (allowDecimals) {
      // Ensure only one decimal point
      const parts = cleaned.split('.');
      if (parts.length > 2) {
        cleaned = parts[0] + '.' + parts.slice(1).join('');
      }
      
      // Limit to specified decimal places
      if (parts.length === 2 && parts[1].length > decimalPlaces) {
        cleaned = parts[0] + '.' + parts[1].slice(0, decimalPlaces);
      }
    }
    
    // If empty, set to empty string
    if (cleaned === '' || cleaned === '.') {
      setNumericValue('');
      onChange('');
      return;
    }
    
    // Remove leading zeros (except for decimals like 0.5)
    if (cleaned.startsWith('0') && cleaned.length > 1 && cleaned[1] !== '.') {
      cleaned = cleaned.replace(/^0+/, '');
    }
    
    setNumericValue(cleaned);
    onChange(cleaned);
  };

  const handleBlur = () => {
    // Format to specified decimal places on blur (if decimals allowed)
    if (numericValue && numericValue !== '') {
      const numValue = parseFloat(numericValue);
      if (!isNaN(numValue)) {
        if (allowDecimals) {
          const formatted = numValue.toFixed(decimalPlaces);
          setNumericValue(formatted);
          onChange(formatted);
        } else {
          // For integers, just ensure it's a valid integer
          const formatted = Math.floor(numValue).toString();
          setNumericValue(formatted);
          onChange(formatted);
        }
      }
    }
  };

  const displayPlaceholder = unitSuffix ? `${placeholder} ${unitSuffix}` : placeholder;
  const displayText = displayValue !== undefined ? displayValue : numericValue;

  return (
    <View style={[styles.container, style]}>
      <View style={styles.inputWrapper}>
        <TextInput
          style={[styles.input, disabled && styles.inputDisabled]}
          value={displayText}
          onChangeText={handleChange}
          onBlur={handleBlur}
          keyboardType={allowDecimals ? 'decimal-pad' : 'numeric'}
          placeholder={placeholder}
          placeholderTextColor={theme.colors.textTertiary}
          selectTextOnFocus={true}
          editable={!disabled}
        />
        {unitSuffix && displayText && (
          <Text style={styles.unitSuffix}>{unitSuffix}</Text>
        )}
        {unitSuffix && !displayText && (
          <Text style={styles.unitSuffixPlaceholder}>{unitSuffix}</Text>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  input: {
    fontSize: 48, // Large, prominent text like payment input
    fontWeight: '400',
    color: theme.colors.text,
    textAlign: 'center',
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    minHeight: 60,
    flex: 1,
  },
  unitSuffix: {
    fontSize: 24,
    fontWeight: '400',
    color: theme.colors.textSecondary,
    marginLeft: theme.spacing.xs,
  },
  unitSuffixPlaceholder: {
    fontSize: 24,
    fontWeight: '400',
    color: theme.colors.textTertiary,
    marginLeft: theme.spacing.xs,
  },
  inputDisabled: {
    opacity: 0.7,
    backgroundColor: theme.colors.surfaceElevated,
  },
});

