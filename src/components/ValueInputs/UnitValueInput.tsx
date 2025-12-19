import React from 'react';
import {View, StyleSheet, Platform} from 'react-native';
import {Picker} from '@react-native-picker/picker';
import {ValueConfig, UnitType, SpecificUnit, VolumeUnit, DistanceUnit, WeightUnit, HeightUnit} from '../../types';
import {getShortUnitLabel} from '../../constants/unitConstants';
import {theme} from '../../design-system';

interface UnitValueInputProps {
  config: ValueConfig;
  unitType: UnitType;
  specificUnit: SpecificUnit;
  currentValue: string;
  onValueChange: (value: string) => void;
}

export const UnitValueInput: React.FC<UnitValueInputProps> = ({
  unitType,
  specificUnit,
  currentValue,
  onValueChange,
}) => {
  // Determine max value based on unit type
  let maxValue = 10000;
  if (unitType === 'volume') {
    maxValue = specificUnit === 'litres' ? 100 : 1000;
  } else if (unitType === 'measurements') {
    maxValue = 10000;
  } else if (unitType === 'distance') {
    maxValue = specificUnit === 'km' || specificUnit === 'miles' ? 1000 : 10000;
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
  picker: {
    width: '100%',
    height: Platform.OS === 'ios' ? 150 : 50,
  },
  pickerItem: {
    fontSize: theme.typography.fontSize.xxxl,
    color: theme.colors.text,
    height: Platform.OS === 'ios' ? 150 : undefined,
  },
});

