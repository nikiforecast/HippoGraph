import React from 'react';
import {Pressable, Text, StyleSheet} from 'react-native';
import Animated from 'react-native-reanimated';
import {EventType} from '../types';
import {useInteractiveScale} from '../design-system/useInteractiveScale';

interface EventButtonProps {
  eventType: EventType;
  onPress: () => void;
}

const EventButton: React.FC<EventButtonProps> = ({eventType, onPress}) => {
  const {animatedStyle, onHoverIn, onHoverOut, onPressIn, onPressOut} =
    useInteractiveScale();

  return (
    <Pressable
      onPress={onPress}
      onHoverIn={onHoverIn}
      onHoverOut={onHoverOut}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={styles.pressable}>
      <Animated.View
        style={[
          styles.button,
          {backgroundColor: eventType.color},
          animatedStyle,
        ]}>
        <Text style={styles.buttonText}>{eventType.name}</Text>
      </Animated.View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  pressable: {
    width: '48%',
    marginBottom: 16,
  },
  button: {
    width: '100%',
    aspectRatio: 1.2,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
  },
});

export default EventButton;
