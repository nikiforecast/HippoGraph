import React from 'react';
import {View, StyleSheet, Platform} from 'react-native';
import {Picker} from '@react-native-picker/picker';
import {Text, theme} from '../design-system';
import {HeightUnit} from '../types';

interface HeightPickerProps {
  value: string;
  unit: HeightUnit;
  onValueChange: (value: string) => void;
  onUnitChange: (unit: HeightUnit) => void;
}

const HeightPicker: React.FC<HeightPickerProps> = ({
  value,
  unit,
  onValueChange,
  onUnitChange,
}) => {
  // Generate arrays for picker items based on unit
  const getValueArray = () => {
    if (unit === 'metric') {
      // Metric: 0-300 cm
      return Array.from({length: 301}, (_, i) => i.toString());
    } else {
      // Imperial: 0-10 feet
      return Array.from({length: 11}, (_, i) => i.toString());
    }
  };

  const getInchesArray = () => {
    // Inches: 0-11
    return Array.from({length: 12}, (_, i) => i.toString());
  };

  const valueArray = getValueArray();
  const inchesArray = getInchesArray();

  // Parse value for imperial (format: "feet.inches" or just feet)
  const parseImperialValue = () => {
    if (!value) return {feet: '0', inches: '0'};
    const parts = value.split('.');
    return {
      feet: parts[0] || '0',
      inches: parts[1] || '0',
    };
  };

  const imperialValue = unit === 'imperial' ? parseImperialValue() : null;

  const handleImperialValueChange = (feet: string, inches: string) => {
    const feetNum = parseInt(feet) || 0;
    const inchesNum = parseInt(inches) || 0;
    if (feetNum === 0 && inchesNum === 0) {
      onValueChange('');
    } else {
      onValueChange(`${feetNum}.${inchesNum}`);
    }
  };

  if (unit === 'metric') {
    return (
      <View style={styles.container}>
        <View style={styles.pickerColumn}>
          <Picker
            selectedValue={value || '0'}
            onValueChange={onValueChange}
            style={styles.picker}
            itemStyle={styles.pickerItem}>
            {valueArray.map(v => (
              <Picker.Item key={v} label={v} value={v} />
            ))}
          </Picker>
          <Text variant="caption" style={styles.label}>cm</Text>
        </View>

        <View style={styles.pickerColumn}>
          <Picker
            selectedValue={unit}
            onValueChange={onUnitChange}
            style={styles.picker}
            itemStyle={styles.pickerItem}>
            <Picker.Item label="Metric (cm)" value="metric" />
            <Picker.Item label="Imperial (ft/in)" value="imperial" />
          </Picker>
          <Text variant="caption" style={styles.label}>unit</Text>
        </View>
      </View>
    );
  } else {
    // Imperial: feet and inches
    return (
      <View style={styles.container}>
        <View style={styles.pickerColumn}>
          <Picker
            selectedValue={imperialValue?.feet || '0'}
            onValueChange={(feet) => handleImperialValueChange(feet, imperialValue?.inches || '0')}
            style={styles.picker}
            itemStyle={styles.pickerItem}>
            {valueArray.map(v => (
              <Picker.Item key={v} label={v} value={v} />
            ))}
          </Picker>
          <Text variant="caption" style={styles.label}>ft</Text>
        </View>

        <View style={styles.pickerColumn}>
          <Picker
            selectedValue={imperialValue?.inches || '0'}
            onValueChange={(inches) => handleImperialValueChange(imperialValue?.feet || '0', inches)}
            style={styles.picker}
            itemStyle={styles.pickerItem}>
            {inchesArray.map(v => (
              <Picker.Item key={v} label={v} value={v} />
            ))}
          </Picker>
          <Text variant="caption" style={styles.label}>in</Text>
        </View>

        <View style={styles.pickerColumn}>
          <Picker
            selectedValue={unit}
            onValueChange={onUnitChange}
            style={styles.picker}
            itemStyle={styles.pickerItem}>
            <Picker.Item label="Metric (cm)" value="metric" />
            <Picker.Item label="Imperial (ft/in)" value="imperial" />
          </Picker>
          <Text variant="caption" style={styles.label}>unit</Text>
        </View>
      </View>
    );
  }
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: Platform.OS === 'ios' ? 0 : theme.spacing.sm,
  },
  pickerColumn: {
    flex: 1,
    alignItems: 'center',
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
    marginTop: Platform.OS === 'ios' ? -theme.spacing.md : theme.spacing.xs,
    color: theme.colors.textSecondary,
    fontWeight: theme.typography.fontWeight.semibold,
  },
});

export default HeightPicker;



