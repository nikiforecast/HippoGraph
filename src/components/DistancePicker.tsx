import React from 'react';
import {View, StyleSheet, Platform} from 'react-native';
import {Picker} from '@react-native-picker/picker';
import {Text, theme} from '../design-system';
import {DistanceUnit} from '../types';

interface DistancePickerProps {
  value: string;
  unit: DistanceUnit;
  onValueChange: (value: string) => void;
  onUnitChange: (unit: DistanceUnit) => void;
}

const DistancePicker: React.FC<DistancePickerProps> = ({
  value,
  unit,
  onValueChange,
  onUnitChange,
}) => {
  // Generate array for picker items based on unit
  const getMaxValue = () => {
    switch (unit) {
      case 'km': return 1000;
      case 'metres': return 10000;
      case 'cm': return 100000;
      case 'miles': return 1000;
      case 'feet': return 50000;
      case 'inches': return 100000;
      default: return 1000;
    }
  };
  
  const maxValue = getMaxValue();
  const valueArray = Array.from({length: maxValue + 1}, (_, i) => i.toString());

  const getUnitLabel = () => {
    switch (unit) {
      case 'cm': return 'cm';
      case 'metres': return 'm';
      case 'km': return 'km';
      case 'inches': return 'in';
      case 'feet': return 'ft';
      case 'miles': return 'mi';
      default: return unit;
    }
  };

  const unitLabel = getUnitLabel();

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
          <Picker.Item label="cm" value="cm" />
          <Picker.Item label="m" value="metres" />
          <Picker.Item label="km" value="km" />
          <Picker.Item label="in" value="inches" />
          <Picker.Item label="ft" value="feet" />
          <Picker.Item label="mi" value="miles" />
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

export default DistancePicker;



