import React from 'react';
import {View, StyleSheet, ViewStyle} from 'react-native';
import {theme} from '../theme';

interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  elevated?: boolean;
  padding?: keyof typeof theme.spacing;
}

export const Card: React.FC<CardProps> = ({
  children,
  style,
  elevated = true,
  padding = 'md',
}) => {
  return (
    <View
      style={[
        styles.base,
        elevated && theme.shadows.md,
        {padding: theme.spacing[padding]},
        style,
      ]}>
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  base: {
    backgroundColor: theme.colors.surfaceElevated,
    borderRadius: theme.borderRadius.lg,
  },
});

