import React from 'react';
import {View, StyleSheet, Platform} from 'react-native';
import {Picker} from '@react-native-picker/picker';
import {Text, theme} from '../design-system';

interface DurationPickerProps {
  hours: string;
  minutes: string;
  seconds: string;
  onHoursChange: (value: string) => void;
  onMinutesChange: (value: string) => void;
  onSecondsChange: (value: string) => void;
}

const DurationPicker: React.FC<DurationPickerProps> = ({
  hours,
  minutes,
  seconds,
  onHoursChange,
  onMinutesChange,
  onSecondsChange,
}) => {
  // Generate arrays for picker items
  const hoursArray = Array.from({length: 24}, (_, i) => i.toString());
  const minutesArray = Array.from({length: 60}, (_, i) => i.toString());
  const secondsArray = Array.from({length: 60}, (_, i) => i.toString());

  return (
    <View style={styles.container}>
      <View style={styles.pickerColumn}>
        <Picker
          selectedValue={hours || '0'}
          onValueChange={onHoursChange}
          style={styles.picker}
          itemStyle={styles.pickerItem}>
          {hoursArray.map(h => (
            <Picker.Item key={h} label={h} value={h} />
          ))}
        </Picker>
        <Text variant="caption" style={styles.label}>hrs</Text>
      </View>

      <View style={styles.pickerColumn}>
        <Picker
          selectedValue={minutes || '0'}
          onValueChange={onMinutesChange}
          style={styles.picker}
          itemStyle={styles.pickerItem}>
          {minutesArray.map(m => (
            <Picker.Item key={m} label={m} value={m} />
          ))}
        </Picker>
        <Text variant="caption" style={styles.label}>mins</Text>
      </View>

      <View style={styles.pickerColumn}>
        <Picker
          selectedValue={seconds || '0'}
          onValueChange={onSecondsChange}
          style={styles.picker}
          itemStyle={styles.pickerItem}>
          {secondsArray.map(s => (
            <Picker.Item key={s} label={s} value={s} />
          ))}
        </Picker>
        <Text variant="caption" style={styles.label}>secs</Text>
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

export default DurationPicker;







