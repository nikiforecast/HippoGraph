import React from 'react';
import {TouchableOpacity, Text, StyleSheet, View} from 'react-native';
import {EventType} from '../types';

interface EventButtonProps {
  eventType: EventType;
  onPress: () => void;
}

const EventButton: React.FC<EventButtonProps> = ({eventType, onPress}) => {
  return (
    <TouchableOpacity
      style={[styles.button, {backgroundColor: eventType.color}]}
      onPress={onPress}
      activeOpacity={0.8}>
      <Text style={styles.buttonText}>{eventType.name}</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    width: '48%',
    aspectRatio: 1.2,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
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

