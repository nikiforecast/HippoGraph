import React, {useState, useEffect, useRef} from 'react';
import {View, StyleSheet, TextInput, Text} from 'react-native';
import {theme} from '../../design-system';

interface DurationInputProps {
  hours: string;
  minutes: string;
  seconds: string;
  onHoursChange: (value: string) => void;
  onMinutesChange: (value: string) => void;
  onSecondsChange: (value: string) => void;
  specificUnit?: 'hours' | 'minutes' | 'seconds';
}

export const DurationInput: React.FC<DurationInputProps> = ({
  hours,
  minutes,
  seconds,
  onHoursChange,
  onMinutesChange,
  onSecondsChange,
  specificUnit = 'minutes',
}) => {
  const [hoursValue, setHoursValue] = useState(hours || '');
  const [minutesValue, setMinutesValue] = useState(minutes || '');
  const [secondsValue, setSecondsValue] = useState(seconds || '');
  const minutesInputRef = useRef<TextInput>(null);
  const secondsInputRef = useRef<TextInput>(null);

  // Sync with props
  useEffect(() => {
    setHoursValue(hours || '');
    setMinutesValue(minutes || '');
    setSecondsValue(seconds || '');
  }, [hours, minutes, seconds]);

  const handleHoursChange = (text: string) => {
    const cleaned = text.replace(/[^0-9]/g, '');
    setHoursValue(cleaned);
    onHoursChange(cleaned);
  };

  const handleMinutesChange = (text: string) => {
    const cleaned = text.replace(/[^0-9]/g, '').slice(0, 2); // Max 2 digits (0-59)
    setMinutesValue(cleaned);
    onMinutesChange(cleaned);
    
    // Auto-focus seconds field when 2 digits are entered
    if (cleaned.length === 2) {
      secondsInputRef.current?.focus();
    }
  };

  const handleSecondsChange = (text: string) => {
    const cleaned = text.replace(/[^0-9]/g, '').slice(0, 2); // Max 2 digits (0-59)
    setSecondsValue(cleaned);
    onSecondsChange(cleaned);
    
    // Blur seconds field when 2 digits are entered to move to next input
    if (cleaned.length === 2) {
      secondsInputRef.current?.blur();
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.inputWrapper}>
        <View style={styles.inputGroup}>
          <TextInput
            style={styles.input}
            value={hoursValue}
            onChangeText={handleHoursChange}
            keyboardType="numeric"
            placeholder="0"
            placeholderTextColor={theme.colors.textTertiary}
            selectTextOnFocus={true}
          />
          {hoursValue && (
            <Text style={styles.unitSuffix}>hrs</Text>
          )}
          {!hoursValue && (
            <Text style={styles.unitSuffixPlaceholder}>hrs</Text>
          )}
        </View>
        <Text style={styles.separator}>:</Text>
        <View style={styles.inputGroup}>
          <TextInput
            ref={minutesInputRef}
            style={styles.input}
            value={minutesValue}
            onChangeText={handleMinutesChange}
            keyboardType="numeric"
            placeholder="0"
            placeholderTextColor={theme.colors.textTertiary}
            selectTextOnFocus={true}
          />
          {minutesValue && (
            <Text style={styles.unitSuffix}>min</Text>
          )}
          {!minutesValue && (
            <Text style={styles.unitSuffixPlaceholder}>min</Text>
          )}
        </View>
        <Text style={styles.separator}>:</Text>
        <View style={styles.inputGroup}>
          <TextInput
            ref={secondsInputRef}
            style={styles.input}
            value={secondsValue}
            onChangeText={handleSecondsChange}
            keyboardType="numeric"
            placeholder="0"
            placeholderTextColor={theme.colors.textTertiary}
            selectTextOnFocus={true}
          />
          {secondsValue && (
            <Text style={styles.unitSuffix}>sec</Text>
          )}
          {!secondsValue && (
            <Text style={styles.unitSuffixPlaceholder}>sec</Text>
          )}
        </View>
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
    gap: 4,
  },
  inputGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    fontSize: 32,
    fontWeight: '400',
    color: theme.colors.text,
    textAlign: 'center',
    paddingVertical: theme.spacing.xs,
    paddingHorizontal: 8,
    minHeight: 50,
    width: 65,
  },
  unitSuffix: {
    fontSize: 16,
    fontWeight: '400',
    color: theme.colors.textSecondary,
    marginLeft: 2,
  },
  unitSuffixPlaceholder: {
    fontSize: 16,
    fontWeight: '400',
    color: theme.colors.textTertiary,
    marginLeft: 2,
  },
  separator: {
    fontSize: 32,
    fontWeight: '400',
    color: theme.colors.text,
    marginHorizontal: 4,
  },
});

