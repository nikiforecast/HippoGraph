import React from 'react';
import {View, StyleSheet, TextInput} from 'react-native';
import {Card, Text, theme} from '../../design-system';

interface NoteInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label?: string;
  embedded?: boolean; // When true, removes Card wrapper and label (for use inside other cards)
}

export const NoteInput: React.FC<NoteInputProps> = ({
  value,
  onChange,
  placeholder = 'Optional note...',
  label = 'Note',
  embedded = false,
}) => {
  const textInput = (
      <TextInput
        style={styles.noteInput}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={theme.colors.textTertiary}
        multiline
        numberOfLines={4}
        returnKeyType="default"
      />
  );

  if (embedded) {
    return textInput;
  }

  return (
    <Card padding="md" style={styles.noteCard}>
      <Text variant="label" style={styles.unitTypeLabel}>
        {label}
      </Text>
      {textInput}
    </Card>
  );
};

const styles = StyleSheet.create({
  noteCard: {
    marginBottom: 0,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  unitTypeLabel: {
    marginBottom: theme.spacing.sm,
  },
  noteInput: {
    fontSize: theme.typography.fontSize.md,
    color: theme.colors.text,
    backgroundColor: 'transparent',
    minHeight: 100,
    textAlignVertical: 'top',
  },
});

