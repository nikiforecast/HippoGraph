import React from 'react';
import {View, StyleSheet} from 'react-native';
import LottieView from 'lottie-react-native';
import {Text, theme} from '../design-system';

export const SplashScreen = () => {
  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <LottieView
          source={require('../../assets/animations/gear-spin.json')}
          autoPlay
          loop
          style={styles.animation}
        />
        <Text variant="heading" style={styles.appName}>
          Hippograph
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    alignItems: 'center',
  },
  animation: {
    width: 120,
    height: 120,
    marginBottom: theme.spacing.lg,
  },
  appName: {
    fontSize: 32,
    fontWeight: theme.typography.fontWeight.bold,
    color: theme.colors.text,
  },
});








