# Color System

## Dark Theme with Turquoise & Purple Highlights

The design system uses a dark color scheme with turquoise and purple as the primary highlight colors.

### Primary Colors (Turquoise)
- **Primary**: `#40E0D0` - Main turquoise for primary actions
- **Primary Dark**: `#2EC4B6` - Darker turquoise for hover/pressed states
- **Primary Light**: `#7FFFD4` - Light turquoise (Aquamarine) for accents

### Secondary Colors (Purple)
- **Secondary**: `#9D4EDD` - Main purple for secondary actions
- **Secondary Dark**: `#7B2CBF` - Darker purple for hover/pressed states
- **Secondary Light**: `#C77DFF` - Light purple for accents

### Dark Theme Colors
- **Background**: `#0A0E27` - Very dark blue-black (main app background)
- **Surface**: `#121629` - Dark blue-gray (card/surface backgrounds)
- **Surface Elevated**: `#1A1F3A` - Slightly lighter dark surface (elevated cards)

### Text Colors
- **Text**: `#FFFFFF` - White (primary text)
- **Text Secondary**: `#B4B8C9` - Light gray (secondary text)
- **Text Tertiary**: `#6B7280` - Medium gray (tertiary/disabled text)

### UI Colors
- **Border**: `#2D3447` - Dark border color
- **Divider**: `#1F2435` - Dark divider color

### Semantic Colors
- **Success**: `#10B981` - Green
- **Warning**: `#F59E0B` - Amber
- **Error**: `#EF4444` - Red
- **Info**: `#3B82F6` - Blue

### Event Type Colors
A vibrant palette that works well on dark backgrounds:
1. Turquoise (`#40E0D0`)
2. Purple (`#9D4EDD`)
3. Pink (`#FF6B9D`)
4. Orange (`#FFB84D`)
5. Teal (`#4ECDC4`)
6. Light Purple (`#A78BFA`)
7. Light Blue (`#60A5FA`)
8. Green (`#34D399`)
9. Rose (`#F472B6`)
10. Indigo (`#818CF8`)

## Usage

```tsx
import {theme} from '../design-system';

// Use colors
const styles = StyleSheet.create({
  container: {
    backgroundColor: theme.colors.background, // Dark background
    color: theme.colors.text, // White text
  },
  button: {
    backgroundColor: theme.colors.primary, // Turquoise
  },
  card: {
    backgroundColor: theme.colors.surfaceElevated, // Elevated dark surface
  },
});
```

## Design Principles

- **High Contrast**: White text on dark backgrounds for readability
- **Vibrant Accents**: Turquoise and purple provide visual interest
- **Layered Surfaces**: Different surface colors create depth
- **Accessible**: High contrast ratios meet WCAG standards













