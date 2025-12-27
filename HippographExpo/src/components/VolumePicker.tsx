import React from 'react';
import {View, StyleSheet, Platform} from 'react-native';
import {Picker} from '@react-native-picker/picker';
import {Text, theme} from '../design-system';
import {VolumeUnit} from '../types';

interface VolumePickerProps {
  value: string;
  unit: VolumeUnit;
  onValueChange: (value: string) => void;
  onUnitChange: (unit: VolumeUnit) => void;
}

const VolumePicker: React.FC<VolumePickerProps> = ({
  value,
  unit,
  onValueChange,
  onUnitChange,
}) => {
  // Generate array for picker items (0-1000 for ml, 0-100 for litres, 0-20 for cups, 0-50 for units)
  const maxValue = unit === 'ml' ? 1000 : unit === 'litres' ? 100 : unit === 'cup' ? 20 : 50;
  const valueArray = Array.from({length: maxValue + 1}, (_, i) => i.toString());

  const unitLabel = unit === 'ml' ? 'ml' : unit === 'litres' ? 'L' : unit === 'cup' ? 'cup' : 'unit';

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
          <Picker.Item label="ml" value="ml" />
          <Picker.Item label="L" value="litres" />
          <Picker.Item label="cup" value="cup" />
          <Picker.Item label="unit" value="unit" />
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

export default VolumePicker;


