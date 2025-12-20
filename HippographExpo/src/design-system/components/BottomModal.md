# BottomModal Component

A standardized bottom sheet modal component that handles all common modal behaviors including keyboard avoidance, safe area handling, and proper layout structure.

## Features

- ✅ **Keyboard Avoidance** - Automatically moves up when keyboard appears
- ✅ **Safe Area Handling** - Respects iOS safe areas (notch, home indicator)
- ✅ **Sticky Footer** - Footer stays at bottom, content scrolls underneath
- ✅ **Backdrop Dismiss** - Tap outside to close
- ✅ **Smooth Animations** - Slide up/down animation
- ✅ **Handle Indicator** - Visual drag handle at top
- ✅ **iOS & Android** - Works on both platforms

## Usage

### Basic Example

```tsx
import {BottomModal, Button} from '../design-system';

<BottomModal
  visible={isVisible}
  onClose={() => setIsVisible(false)}
  title="Modal Title"
  subtitle="Optional subtitle text"
  footer={
    <View style={styles.footer}>
      <Button title="Cancel" onPress={onClose} variant="ghost" />
      <Button title="Save" onPress={onSave} variant="primary" />
    </View>
  }>
  <Text>Your modal content goes here</Text>
</BottomModal>
```

### With Form Inputs

```tsx
<BottomModal
  visible={visible}
  onClose={onClose}
  title="Edit Profile"
  subtitle="Update your information"
  footer={
    <View style={styles.footer}>
      <Button title="Cancel" onPress={onClose} variant="ghost" style={{flex: 1}} />
      <Button title="Save" onPress={handleSave} variant="primary" style={{flex: 1}} />
    </View>
  }>
  <TextInput
    placeholder="Name"
    value={name}
    onChangeText={setName}
  />
  <TextInput
    placeholder="Email"
    value={email}
    onChangeText={setEmail}
  />
</BottomModal>
```

## Props

| Prop | Type | Required | Default | Description |
|------|------|----------|---------|-------------|
| `visible` | `boolean` | ✅ | - | Controls modal visibility |
| `onClose` | `() => void` | ✅ | - | Called when modal should close |
| `title` | `string` | ✅ | - | Modal title text |
| `subtitle` | `string` | ❌ | - | Optional subtitle below title |
| `children` | `ReactNode` | ✅ | - | Modal content (scrollable) |
| `footer` | `ReactNode` | ❌ | - | Sticky footer content (usually buttons) |
| `maxHeight` | `string` | ❌ | `'85%'` | Maximum height of modal |

## Footer Button Pattern

The recommended pattern for footer buttons is two equal-width buttons in a row:

```tsx
const styles = StyleSheet.create({
  footer: {
    flexDirection: 'row',
    gap: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  button: {
    flex: 1, // Makes buttons equal width
  },
});

// Usage
<View style={styles.footer}>
  <Button title="Cancel" style={styles.button} />
  <Button title="Save" style={styles.button} />
</View>
```

## Keyboard Handling

The modal automatically handles keyboard appearance:
- When keyboard shows → Modal moves up to stay visible
- When keyboard hides → Modal returns to normal position
- Footer always stays visible above keyboard
- Content scrolls underneath footer

No additional keyboard handling code needed in your modal!

## Migration from Old Modals

**Before** (manual modal setup):
```tsx
<Modal visible={visible} transparent animationType="slide">
  <View style={styles.overlay}>
    <TouchableOpacity style={styles.backdrop} onPress={onClose} />
    <View style={styles.modalContainer}>
      <SafeAreaView>
        <View style={styles.handle} />
        <View style={styles.header}>
          <Text>Title</Text>
        </View>
        <ScrollView>
          {/* content */}
        </ScrollView>
        <View style={styles.footer}>
          {/* buttons */}
        </View>
      </SafeAreaView>
    </View>
  </View>
</Modal>
```

**After** (using BottomModal):
```tsx
<BottomModal
  visible={visible}
  onClose={onClose}
  title="Title"
  footer={/* buttons */}>
  {/* content */}
</BottomModal>
```

Much cleaner and consistent! 🎉

