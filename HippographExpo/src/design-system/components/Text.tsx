import React from 'react';
import {Text as RNText, TextProps as RNTextProps, StyleSheet} from 'react-native';
import {theme} from '../theme';

export type TextVariant =
  | 'heading'
  | 'subheading'
  | 'body'
  | 'caption'
  | 'label';

interface TextProps extends RNTextProps {
  variant?: TextVariant;
  color?: keyof typeof theme.colors;
  bold?: boolean;
}

export const Text: React.FC<TextProps> = ({
  variant = 'body',
  color = 'text',
  bold = false,
  style,
  children,
  ...props
}) => {
  return (
    <RNText
      style={[
        styles.base,
        styles[variant],
        {color: theme.colors[color]},
        bold && styles.bold,
        style,
      ]}
      {...props}>
      {children}
    </RNText>
  );
};

const styles = StyleSheet.create({
  base: {
    fontFamily: 'System', // Use system font
  },
  heading: {
    fontSize: theme.typography.fontSize.xxl,
    fontWeight: theme.typography.fontWeight.bold,
    lineHeight: theme.typography.fontSize.xxl * theme.typography.lineHeight.tight,
  },
  subheading: {
    fontSize: theme.typography.fontSize.xl,
    fontWeight: theme.typography.fontWeight.semibold,
    lineHeight: theme.typography.fontSize.xl * theme.typography.lineHeight.normal,
  },
  body: {
    fontSize: theme.typography.fontSize.md,
    fontWeight: theme.typography.fontWeight.regular,
    lineHeight: theme.typography.fontSize.md * theme.typography.lineHeight.normal,
  },
  caption: {
    fontSize: theme.typography.fontSize.sm,
    fontWeight: theme.typography.fontWeight.regular,
    lineHeight: theme.typography.fontSize.sm * theme.typography.lineHeight.normal,
    color: theme.colors.textSecondary,
  },
  label: {
    fontSize: theme.typography.fontSize.sm,
    fontWeight: theme.typography.fontWeight.semibold,
    lineHeight: theme.typography.fontSize.sm * theme.typography.lineHeight.normal,
  },
  bold: {
    fontWeight: theme.typography.fontWeight.bold,
  },
});

