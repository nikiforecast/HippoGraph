import React from 'react';
import {View, StyleSheet, ViewStyle, TouchableOpacity} from 'react-native';
import {theme} from '../theme';

interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  elevated?: boolean; // Only applies shadow if card is clickable
  padding?: keyof typeof theme.spacing;
  onPress?: () => void; // Makes card clickable
  activeOpacity?: number;
}

export const Card: React.FC<CardProps> = ({
  children,
  style,
  elevated = false, // Default to no shadow
  padding = 'md',
  onPress,
  activeOpacity = 0.7,
}) => {
  const cardStyle = [
    styles.base,
    {padding: theme.spacing[padding]},
    // Only apply shadow if card is clickable (has onPress)
    onPress && elevated && theme.shadows.md,
    style,
  ];

  if (onPress) {
    return (
      <TouchableOpacity
        style={cardStyle}
        onPress={onPress}
        activeOpacity={activeOpacity}>
        {children}
      </TouchableOpacity>
    );
  }

  return <View style={cardStyle}>{children}</View>;
};

const styles = StyleSheet.create({
  base: {
    backgroundColor: theme.colors.surfaceElevated,
    borderRadius: theme.borderRadius.lg,
  },
});

