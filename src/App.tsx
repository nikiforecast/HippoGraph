import React from 'react';
import {View, StyleSheet} from 'react-native';
import {StatusBar} from 'expo-status-bar';
import {Text, Button, Card, theme} from './design-system';

const App = () => {
  return (
    <View style={styles.container}>
      <StatusBar style="auto" />
      <Card elevated padding="lg" style={styles.card}>
        <Text variant="heading" style={styles.title}>
          Hello and welcome to Hippograph
        </Text>
        <Text variant="body" color="textSecondary" style={styles.subtitle}>
          Your design system is ready to use!
        </Text>
        <View style={styles.buttonContainer}>
          <Button
            title="Get Started"
            onPress={() => console.log('Button pressed!')}
            variant="primary"
            size="large"
            fullWidth
          />
        </View>
      </Card>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    padding: theme.spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 400,
  },
  title: {
    marginBottom: theme.spacing.sm,
    textAlign: 'center',
  },
  subtitle: {
    marginBottom: theme.spacing.lg,
    textAlign: 'center',
  },
  buttonContainer: {
    marginTop: theme.spacing.md,
  },
});

export default App;
