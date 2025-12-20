import React, {useRef, useEffect} from 'react';
import {View, StyleSheet, TouchableOpacity, Animated, Platform} from 'react-native';
import {theme} from '../../design-system';
import * as Haptics from 'expo-haptics';

interface TrafficLightsInputProps {
  value: string;
  onChange: (value: string) => void;
}

const TRAFFIC_LIGHTS = [
  {value: 'Red', color: theme.colors.error},
  {value: 'Amber', color: theme.colors.warning},
  {value: 'Green', color: theme.colors.success},
];

export const TrafficLightsInput: React.FC<TrafficLightsInputProps> = ({
  value,
  onChange,
}) => {
  // Create animated values for each light
  const scaleAnims = useRef(
    TRAFFIC_LIGHTS.reduce((acc, light) => {
      acc[light.value] = new Animated.Value(1);
      return acc;
    }, {} as Record<string, Animated.Value>)
  ).current;

  return (
    <View style={styles.container}>
      {TRAFFIC_LIGHTS.map(light => {
        const isSelected = value === light.value;
        const scale = scaleAnims[light.value];
        
        return (
          <Animated.View
            key={light.value}
            style={{
              transform: [{scale}],
            }}>
            <TouchableOpacity
              style={[
                styles.circle,
                {backgroundColor: light.color},
                isSelected ? styles.circleSelected : styles.circleUnselected,
              ]}
              onPress={() => {
                // Haptic feedback
                if (Platform.OS === 'ios') {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                } else {
                  Haptics.selectionAsync();
                }
                
                // Animate
                Animated.sequence([
                  Animated.timing(scale, {
                    toValue: 0.85,
                    duration: 100,
                    useNativeDriver: true,
                  }),
                  Animated.spring(scale, {
                    toValue: 1,
                    friction: 3,
                    tension: 40,
                    useNativeDriver: true,
                  }),
                ]).start();
                
                onChange(light.value);
              }}
              activeOpacity={0.8}
            />
          </Animated.View>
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
    gap: theme.spacing.lg,
    paddingVertical: theme.spacing.sm,
  },
  circle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  circleSelected: {
    borderColor: theme.colors.text,
    borderWidth: 3,
  },
  circleUnselected: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
});



