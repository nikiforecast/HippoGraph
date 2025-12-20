import React from 'react';
import {View, StyleSheet, TouchableOpacity} from 'react-native';
import {theme} from '../../design-system';
import * as Haptics from 'expo-haptics';

interface TrafficLightsInputProps {
  value: string;
  onChange: (value: string) => void;
}

const TRAFFIC_LIGHTS = [
  {value: 'Red', color: '#EF4444'},
  {value: 'Amber', color: '#F59E0B'},
  {value: 'Green', color: '#10B981'},
];

export const TrafficLightsInput: React.FC<TrafficLightsInputProps> = ({
  value,
  onChange,
}) => {
  return (
    <View style={styles.container}>
      {TRAFFIC_LIGHTS.map(light => {
        const isSelected = value === light.value;
        return (
          <TouchableOpacity
            key={light.value}
            style={[
              styles.circle,
              {borderColor: light.color},
              isSelected && {backgroundColor: light.color},
            ]}
            onPress={() => {
              onChange(light.value);
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            }}
            activeOpacity={0.7}>
            {isSelected && <View style={styles.innerCircle} />}
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
  },
  circle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  innerCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.surface,
  },
});



