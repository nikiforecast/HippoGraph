# Design System

This directory contains the design system for Hippograph - a centralized system for consistent styling and components.

## Structure

```
design-system/
├── theme.ts              # Design tokens (colors, spacing, typography, etc.)
├── components/           # Reusable UI components
│   ├── Button.tsx
│   ├── Card.tsx
│   ├── Text.tsx
│   └── Input.tsx
└── index.ts             # Main export file
```

## Usage

### Import Components

```tsx
import {Button, Card, Text, Input, theme} from '../design-system';

// Use components
<Button title="Click me" onPress={handlePress} variant="primary" />
<Card elevated><Text>Content</Text></Card>
<Text variant="heading">Title</Text>
<Input label="Email" placeholder="Enter email" />
```

### Use Theme Tokens

```tsx
import {theme} from '../design-system';

const styles = StyleSheet.create({
  container: {
    padding: theme.spacing.md,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
  },
});
```

## Components

### Button

```tsx
<Button
  title="Submit"
  onPress={handlePress}
  variant="primary"      // 'primary' | 'secondary' | 'outline' | 'ghost'
  size="medium"          // 'small' | 'medium' | 'large'
  disabled={false}
  loading={false}
  fullWidth={false}
/>
```

### Card

```tsx
// Non-clickable card (no shadow)
<Card padding="md">
  <Text>Card content</Text>
</Card>

// Clickable card (with shadow)
<Card elevated padding="md" onPress={handlePress}>
  <Text>Clickable card</Text>
</Card>
```

**Note**: Shadows are only applied when the card is clickable (`onPress` prop provided) AND `elevated` is true.

### Text

```tsx
<Text variant="heading" color="text" bold>
  Title
</Text>
```

Variants: `heading`, `subheading`, `body`, `caption`, `label`

### Input

```tsx
<Input
  label="Email"
  placeholder="Enter your email"
  error="Invalid email"
  helperText="We'll never share your email"
/>
```

## Customization

To customize the design system:

1. **Colors**: Edit `theme.ts` → `colors` object
2. **Spacing**: Edit `theme.ts` → `spacing` object
3. **Typography**: Edit `theme.ts` → `typography` object
4. **Components**: Modify individual component files in `components/`

## Best Practices

1. **Always use design system components** instead of raw React Native components when possible
2. **Use theme tokens** for spacing, colors, and typography
3. **Keep components consistent** - if you need a new variant, add it to the design system
4. **Document new components** in this README

