/**
 * Design System Theme
 * Centralized design tokens for consistent styling across the app
 */

export const colors = {
  // Primary colors - Turquoise
  primary: '#40E0D0', // Turquoise
  primaryDark: '#2EC4B6', // Darker turquoise
  primaryLight: '#7FFFD4', // Light turquoise (Aquamarine)
  
  // Secondary colors - Purple
  secondary: '#9D4EDD', // Purple
  secondaryDark: '#7B2CBF', // Darker purple
  secondaryLight: '#C77DFF', // Light purple
  
  // Dark theme colors
  background: '#0A0E27', // Very dark blue-black
  surface: '#121629', // Dark blue-gray
  surfaceElevated: '#1A1F3A', // Slightly lighter dark surface
  
  text: '#FFFFFF', // White text
  textSecondary: '#B4B8C9', // Light gray for secondary text
  textTertiary: '#6B7280', // Medium gray for tertiary text
  
  border: '#2D3447', // Dark border
  divider: '#1F2435', // Dark divider
  
  // Semantic colors (adjusted for dark theme)
  success: '#10B981', // Green
  warning: '#F59E0B', // Amber
  error: '#EF4444', // Red
  info: '#3B82F6', // Blue
  
  // Event type colors (vibrant colors that work on dark background)
  eventColors: [
    '#40E0D0', // Turquoise
    '#9D4EDD', // Purple
    '#FF6B9D', // Pink
    '#FFB84D', // Orange
    '#4ECDC4', // Teal
    '#A78BFA', // Light purple
    '#60A5FA', // Light blue
    '#34D399', // Green
    '#F472B6', // Rose
    '#818CF8', // Indigo
  ],
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const typography = {
  // Font sizes
  fontSize: {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 18,
    xl: 20,
    xxl: 24,
    xxxl: 28,
    display: 32,
  },
  
  // Font weights
  fontWeight: {
    regular: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
  },
  
  // Line heights
  lineHeight: {
    tight: 1.2,
    normal: 1.5,
    relaxed: 1.75,
  },
};

export const borderRadius = {
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  full: 9999,
};

export const shadows = {
  sm: {
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 3,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.4,
    shadowRadius: 6,
    elevation: 5,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 8},
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 8,
  },
};

export const theme = {
  colors,
  spacing,
  typography,
  borderRadius,
  shadows,
};

export type Theme = typeof theme;

