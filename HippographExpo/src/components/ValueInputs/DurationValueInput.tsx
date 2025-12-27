import React from 'react';
import {View, StyleSheet} from 'react-native';
import DurationPicker from '../DurationPicker';
import {ValueConfig} from '../../types';

interface DurationValueInputProps {
  config: ValueConfig;
  value: {hours: string; minutes: string; seconds: string} | undefined;
  onHoursChange: (h: string) => void;
  onMinutesChange: (m: string) => void;
  onSecondsChange: (s: string) => void;
}

export const DurationValueInput: React.FC<DurationValueInputProps> = ({
  value,
  onHoursChange,
  onMinutesChange,
  onSecondsChange,
}) => {
  return (
    <DurationPicker
      hours={value?.hours || ''}
      minutes={value?.minutes || ''}
      seconds={value?.seconds || ''}
      onHoursChange={onHoursChange}
      onMinutesChange={onMinutesChange}
      onSecondsChange={onSecondsChange}
    />
  );
};





