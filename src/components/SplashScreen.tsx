import React from 'react';
import {View, StyleSheet} from 'react-native';
import LottieView from 'lottie-react-native';
import {Text, theme} from '../design-system';

export const SplashScreen = () => {
  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <LottieView
          source={require('../../assets/animations/hippo.json')}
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
    backgroundColor: '#131628',
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    alignItems: 'center',
  },
  animation: {
    width: 280,
    height: 200,
    marginBottom: theme.spacing.lg,
  },
  appName: {
    fontSize: 32,
    fontWeight: theme.typography.fontWeight.bold,
    color: theme.colors.text,
  },
});









