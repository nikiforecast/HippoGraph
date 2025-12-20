import React from 'react';
import {View, Text, TouchableOpacity, StyleSheet} from 'react-native';
import {TimeFrame} from '../types';

interface TimeFrameSelectorProps {
  selectedTimeFrame: TimeFrame;
  onTimeFrameChange: (timeFrame: TimeFrame) => void;
}

const TimeFrameSelector: React.FC<TimeFrameSelectorProps> = ({
  selectedTimeFrame,
  onTimeFrameChange,
}) => {
  const timeFrames: {label: string; value: TimeFrame}[] = [
    {label: 'Day', value: 'day'},
    {label: 'Week', value: 'week'},
    {label: 'Month', value: 'month'},
  ];

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Time Frame</Text>
      <View style={styles.buttonGroup}>
        {timeFrames.map(tf => (
          <TouchableOpacity
            key={tf.value}
            style={[
              styles.button,
              selectedTimeFrame === tf.value && styles.buttonSelected,
            ]}
            onPress={() => onTimeFrameChange(tf.value)}>
            <Text
              style={[
                styles.buttonText,
                selectedTimeFrame === tf.value && styles.buttonTextSelected,
              ]}>
              {tf.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 24,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
    marginBottom: 8,
  },
  buttonGroup: {
    flexDirection: 'row',
    gap: 8,
  },
  button: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: '#e0e0e0',
    alignItems: 'center',
  },
  buttonSelected: {
    backgroundColor: '#4ECDC4',
    borderColor: '#4ECDC4',
  },
  buttonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#666',
  },
  buttonTextSelected: {
    color: '#fff',
    fontWeight: '600',
  },
});

export default TimeFrameSelector;

