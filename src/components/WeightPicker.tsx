import React from 'react';
import {View, StyleSheet, Platform} from 'react-native';
import {Picker} from '@react-native-picker/picker';
import {Text, theme} from '../design-system';
import {WeightUnit} from '../types';

interface WeightPickerProps {
  value: string;
  unit: WeightUnit;
  onValueChange: (value: string) => void;
  onUnitChange: (unit: WeightUnit) => void;
}

const WeightPicker: React.FC<WeightPickerProps> = ({
  value,
  unit,
  onValueChange,
  onUnitChange,
}) => {
  // Generate array for picker items (0-500 for kg, 0-1000 for pounds)
  const maxValue = unit === 'kg' ? 500 : 1000;
  const valueArray = Array.from({length: maxValue + 1}, (_, i) => i.toString());

  const unitLabel = unit === 'kg' ? 'kg' : 'lb';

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
        <Text variant="caption" style={styles.label}>{unitLabel}</Text>
      </View>

      <View style={styles.pickerColumn}>
        <Picker
          selectedValue={unit}
          onValueChange={onUnitChange}
          style={styles.picker}
          itemStyle={styles.pickerItem}>
          <Picker.Item label="kg" value="kg" />
          <Picker.Item label="lb" value="pounds" />
        </Picker>
        <Text variant="caption" style={styles.label}>unit</Text>
      </View>
    </View>
  );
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

export default WeightPicker;



