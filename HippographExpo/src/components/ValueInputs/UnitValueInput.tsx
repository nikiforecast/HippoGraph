import React, {useState, useRef, useEffect} from 'react';
import {View, StyleSheet, Platform, TextInput} from 'react-native';
import {Picker} from '@react-native-picker/picker';
import {Text, theme} from '../../design-system';
import {ValueConfig, UnitType, SpecificUnit, VolumeUnit, DistanceUnit, WeightUnit, HeightUnit} from '../../types';
import {getShortUnitLabel} from '../../constants/unitConstants';
import {DistanceInput} from './DistanceInput';

interface UnitValueInputProps {
  config: ValueConfig;
  unitType: UnitType;
  specificUnit: SpecificUnit;
  currentValue: string;
  onValueChange: (value: string) => void;
  isRecordMode?: boolean; // Add this to know if we're in record mode
  allowDecimals?: boolean; // Allow decimal input (for DistanceInput)
  decimalPlaces?: number; // Number of decimal places (for DistanceInput)
  placeholder?: string; // Placeholder text (for DistanceInput)
  unitSuffix?: string; // Unit suffix to display (for DistanceInput)
  disabled?: boolean; // Disable the input (for DistanceInput)
  displayValue?: string; // Formatted display value (for DistanceInput)
}

export const UnitValueInput: React.FC<UnitValueInputProps> = ({
  unitType,
  specificUnit,
  currentValue,
  onValueChange,
  isRecordMode = false,
  allowDecimals = true,
  decimalPlaces = 2,
  placeholder = '0.00',
  unitSuffix = '',
  disabled = false,
  displayValue,
}) => {
  // Special handling for all unit types in record mode: use DistanceInput component
  if (isRecordMode) {
    return (
      <DistanceInput
        value={currentValue || ''}
        onChange={onValueChange}
        placeholder={placeholder}
        allowDecimals={allowDecimals}
        decimalPlaces={decimalPlaces}
        unitSuffix={unitSuffix}
        disabled={disabled}
        displayValue={displayValue}
      />
    );
  }

  // Special handling for distance: 3 pickers (integer, decimal1, decimal2) - for non-record mode
  if (unitType === 'distance') {
    // Parse current value to extract integer and decimal parts
    const parseDecimalValue = () => {
      if (!currentValue || currentValue === '0' || currentValue === '') {
        return {integer: '0', decimal1: '0', decimal2: '0'};
      }
      const numValue = parseFloat(currentValue);
      if (isNaN(numValue)) {
        return {integer: '0', decimal1: '0', decimal2: '0'};
      }
      const integer = Math.floor(numValue).toString();
      const decimalPart = (numValue % 1).toFixed(2).substring(2); // Get 2 decimal digits
      return {
        integer,
        decimal1: decimalPart[0] || '0',
        decimal2: decimalPart[1] || '0',
      };
    };

    const {integer, decimal1, decimal2} = parseDecimalValue();
    
    // Determine max integer value based on distance unit
    let maxInteger = 1000;
    if (specificUnit === 'km' || specificUnit === 'miles') {
      maxInteger = 1000;
    } else {
      maxInteger = 10000;
    }
    
    const integerArray = Array.from({length: maxInteger + 1}, (_, i) => i.toString());
    const decimalArray = Array.from({length: 10}, (_, i) => i.toString());
    
    const handleIntegerChange = (intValue: string) => {
      const dec1 = decimal1 || '0';
      const dec2 = decimal2 || '0';
      if (intValue === '0' && dec1 === '0' && dec2 === '0') {
        onValueChange('0');
      } else {
        onValueChange(`${intValue}.${dec1}${dec2}`);
      }
    };
    
    const handleDecimal1Change = (dec1Value: string) => {
      const int = integer || '0';
      const dec2 = decimal2 || '0';
      if (int === '0' && dec1Value === '0' && dec2 === '0') {
        onValueChange('0');
      } else {
        onValueChange(`${int}.${dec1Value}${dec2}`);
      }
    };
    
    const handleDecimal2Change = (dec2Value: string) => {
      const int = integer || '0';
      const dec1 = decimal1 || '0';
      if (int === '0' && dec1 === '0' && dec2Value === '0') {
        onValueChange('0');
      } else {
        onValueChange(`${int}.${dec1}${dec2Value}`);
      }
    };
    
    return (
      <View style={styles.distancePickerContainer}>
        <View style={styles.pickerColumn}>
          <Picker
            selectedValue={integer}
            onValueChange={handleIntegerChange}
            style={styles.picker}
            itemStyle={styles.pickerItem}>
            {integerArray.map(v => (
              <Picker.Item key={v} label={v} value={v} />
            ))}
          </Picker>
        </View>
        <View style={styles.decimalSeparator}>
          <Text variant="body" style={styles.decimalDot}>.</Text>
        </View>
        <View style={styles.pickerColumn}>
          <Picker
            selectedValue={decimal1}
            onValueChange={handleDecimal1Change}
            style={styles.picker}
            itemStyle={styles.pickerItem}>
            {decimalArray.map(v => (
              <Picker.Item key={v} label={v} value={v} />
            ))}
          </Picker>
        </View>
        <View style={styles.pickerColumn}>
          <Picker
            selectedValue={decimal2}
            onValueChange={handleDecimal2Change}
            style={styles.picker}
            itemStyle={styles.pickerItem}>
            {decimalArray.map(v => (
              <Picker.Item key={v} label={v} value={v} />
            ))}
          </Picker>
        </View>
      </View>
    );
  }
  
  // Default behavior for other unit types (single picker)
  // Determine max value based on unit type
  let maxValue = 10000;
  if (unitType === 'volume') {
    if (specificUnit === 'litres') {
      maxValue = 100;
    } else if (specificUnit === 'cup') {
      maxValue = 20;
    } else {
      maxValue = 1000;
    }
  } else if (unitType === 'measurements') {
    maxValue = 10000;
  } else if (unitType === 'weight') {
    maxValue = 1000;
  }
  
  const valueArray = Array.from({length: maxValue + 1}, (_, i) => i.toString());
  
  return (
    <View style={styles.pickerContainer}>
      <Picker
        selectedValue={currentValue}
        onValueChange={onValueChange}
        style={styles.picker}
        itemStyle={styles.pickerItem}>
        {valueArray.map(v => (
          <Picker.Item key={v} label={v} value={v} />
        ))}
      </Picker>
    </View>
  );
};

const styles = StyleSheet.create({
  pickerContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  distancePickerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.xs,
  },
  pickerColumn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  decimalSeparator: {
    justifyContent: 'center',
    alignItems: 'center',
    height: Platform.OS === 'ios' ? 150 : 50, // Match picker height
    marginTop: Platform.OS === 'ios' ? -50 : -15, // Move down slightly
  },
  decimalDot: {
    fontSize: Platform.OS === 'ios' ? 60 : 40, // Much larger to match picker item size
    color: theme.colors.text,
    fontWeight: '300',
    lineHeight: Platform.OS === 'ios' ? 150 : 50, // Match picker item height for vertical alignment
    textAlignVertical: 'center',
  },
  picker: {
    width: '100%',
    height: Platform.OS === 'ios' ? 150 : 50,
  },
  pickerItem: {
    fontSize: theme.typography.fontSize.xxxl,
    color: theme.colors.text,
    height: Platform.OS === 'ios' ? 150 : undefined,
  },
  label: {
    marginTop: theme.spacing.xs,
    color: theme.colors.textSecondary,
  },
});

