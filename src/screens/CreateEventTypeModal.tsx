import React, {useState, useEffect} from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
} from 'react-native';
import {BottomModal, Text, Button, theme} from '../design-system';
import StorageService from '../services/StorageService';
import {EventType, ValueType, UnitType} from '../types';

interface CreateEventTypeModalProps {
  visible: boolean;
  onClose: () => void;
  onEventTypeCreated: () => void;
  eventType?: EventType; // Optional: if provided, modal is in edit mode
}

const COLORS = theme.colors.eventColors.slice(0, 6);

const VALUE_TYPES: {value: ValueType, label: string}[] = [
  {value: 'none', label: 'None'},
  {value: 'units', label: 'Units'},
  {value: 'rating', label: 'Rating'},
  {value: 'size', label: 'Size'},
  {value: 'rag', label: 'RAG'},
];

const UNIT_TYPES: {value: UnitType, label: string}[] = [
  {value: 'volume', label: 'Volume'},
  {value: 'time', label: 'Time'},
  {value: 'distance', label: 'Distance'},
  {value: 'weight', label: 'Weight'},
  {value: 'height', label: 'Height'},
];

const CreateEventTypeModal: React.FC<CreateEventTypeModalProps> = ({
  visible,
  onClose,
  onEventTypeCreated,
  eventType,
}) => {
  const [formName, setFormName] = useState('');
  const [formColor, setFormColor] = useState(COLORS[0]);
  const [formEmoji, setFormEmoji] = useState('');
  const [formValueType, setFormValueType] = useState<ValueType>('none');
  const [formUnitType, setFormUnitType] = useState<UnitType>('volume');

  // Debug logging
  useEffect(() => {
    console.log('CreateEventTypeModal visible prop changed to:', visible);
  }, [visible]);

  // Update form when eventType changes (for edit mode)
  useEffect(() => {
    if (eventType) {
      setFormName(eventType.name);
      setFormColor(eventType.color);
      setFormEmoji(eventType.icon || '');
      setFormValueType(eventType.valueType || 'none');
      setFormUnitType(eventType.unitType || 'volume');
    } else {
      setFormName('');
      setFormColor(COLORS[0]);
      setFormEmoji('');
      setFormValueType('none');
      setFormUnitType('volume');
    }
  }, [eventType, visible]);

  const handleSave = async () => {
    if (!formName.trim()) {
      Alert.alert('Error', 'Please enter an event name');
      return;
    }

    try {
      if (eventType) {
        // Edit mode: update existing event type
        const updatedEventType: EventType = {
          ...eventType,
          name: formName.trim(),
          color: formColor,
          icon: formEmoji.trim() || undefined,
          valueType: formValueType,
          unitType: formValueType === 'units' ? formUnitType : undefined,
        };
        const allTypes = await StorageService.getEventTypes();
        const updatedTypes = allTypes.map(t =>
          t.id === eventType.id ? updatedEventType : t
        );
        await StorageService.saveEventTypes(updatedTypes);
      } else {
        // Create mode: add new event type
        const newEventType: EventType = {
          id: Date.now().toString(),
          name: formName.trim(),
          color: formColor,
          icon: formEmoji.trim() || undefined,
          valueType: formValueType,
          unitType: formValueType === 'units' ? formUnitType : undefined,
        };
        await StorageService.addEventType(newEventType);
      }
      setFormName('');
      setFormColor(COLORS[0]);
      setFormEmoji('');
      setFormValueType('none');
      setFormUnitType('volume');
      onEventTypeCreated();
      onClose();
    } catch (error) {
      Alert.alert('Error', `Failed to ${eventType ? 'update' : 'create'} event type`);
    }
  };

  return (
    <BottomModal
      visible={visible}
      onClose={onClose}
      title={eventType ? 'Edit event type' : 'Create event type'}
      subtitle={eventType
        ? 'Update the event type details'
        : 'Add a new type of event to track'}
      footer={
        <View style={styles.footer}>
          <Button
            title="Cancel"
            onPress={onClose}
            variant="ghost"
            size="medium"
            style={styles.cancelButton}
          />
          <Button
            title={eventType ? 'Save' : 'Create'}
            onPress={handleSave}
            variant="primary"
            size="medium"
            style={styles.saveButton}
            disabled={!formName.trim()}
          />
        </View>
      }>
      <View style={styles.inputSection}>
        <Text variant="label" style={styles.inputLabel}>
          Name
        </Text>
        <TextInput
          style={styles.input}
          value={formName}
          onChangeText={setFormName}
          placeholder="Enter event name"
          placeholderTextColor={theme.colors.textTertiary}
          autoFocus
        />
      </View>

      <View style={styles.inputSection}>
        <Text variant="label" style={styles.inputLabel}>
          Emoji (optional)
        </Text>
        <TextInput
          style={styles.emojiInput}
          value={formEmoji}
          onChangeText={setFormEmoji}
          placeholder=""
          maxLength={10}
          keyboardType="default"
        />
      </View>

      <View style={styles.inputSection}>
        <Text variant="label" style={styles.inputLabel}>
          Value Type
        </Text>
        <View style={styles.valueTypeGrid}>
          {VALUE_TYPES.map(vt => (
            <TouchableOpacity
              key={vt.value}
              style={[
                styles.valueTypeOption,
                formValueType === vt.value && styles.valueTypeOptionSelected,
              ]}
              onPress={() => setFormValueType(vt.value)}>
              <Text 
                style={[
                  styles.valueTypeText,
                  formValueType === vt.value && styles.valueTypeTextSelected,
                ]}>
                {vt.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {formValueType === 'units' && (
        <View style={styles.inputSection}>
          <Text variant="label" style={styles.inputLabel}>
            Unit Type
          </Text>
          <View style={styles.unitTypeGrid}>
            {UNIT_TYPES.map(ut => (
              <TouchableOpacity
                key={ut.value}
                style={[
                  styles.unitTypeOption,
                  formUnitType === ut.value && styles.unitTypeOptionSelected,
                ]}
                onPress={() => setFormUnitType(ut.value)}>
                <Text 
                  style={[
                    styles.unitTypeText,
                    formUnitType === ut.value && styles.unitTypeTextSelected,
                  ]}>
                  {ut.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      <View style={styles.colorSection}>
        <Text variant="label" style={styles.inputLabel}>
          Color
        </Text>
        <View style={styles.colorGrid}>
          {COLORS.map(color => (
            <TouchableOpacity
              key={color}
              style={[
                styles.colorOption,
                {backgroundColor: color},
                formColor === color && styles.colorOptionSelected,
              ]}
              onPress={() => setFormColor(color)}
            />
          ))}
        </View>
      </View>
    </BottomModal>
  );
};

const styles = StyleSheet.create({
  inputSection: {
    marginBottom: theme.spacing.lg,
  },
  colorSection: {
    marginBottom: 0,
  },
  inputLabel: {
    marginBottom: theme.spacing.xs,
  },
  input: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    fontSize: theme.typography.fontSize.md,
    color: theme.colors.text,
    backgroundColor: theme.colors.background,
    minHeight: 52,
  },
  emojiInput: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    fontSize: 32,
    color: theme.colors.text,
    backgroundColor: theme.colors.background,
    minHeight: 52,
    textAlign: 'center',
  },
  valueTypeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.sm,
  },
  valueTypeOption: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.background,
  },
  valueTypeOptionSelected: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  valueTypeText: {
    fontSize: theme.typography.fontSize.sm,
    color: theme.colors.text,
  },
  valueTypeTextSelected: {
    color: '#FFFFFF',
    fontWeight: theme.typography.fontWeight.semibold,
  },
  unitTypeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.sm,
  },
  unitTypeOption: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.background,
  },
  unitTypeOptionSelected: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  unitTypeText: {
    fontSize: theme.typography.fontSize.sm,
    color: theme.colors.text,
  },
  unitTypeTextSelected: {
    color: '#FFFFFF',
    fontWeight: theme.typography.fontWeight.semibold,
  },
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.md,
    marginTop: theme.spacing.sm,
  },
  colorOption: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  colorOptionSelected: {
    borderColor: theme.colors.text,
    borderWidth: 3,
  },
  footer: {
    flexDirection: 'row',
    gap: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  cancelButton: {
    flex: 1,
  },
  saveButton: {
    flex: 1,
  },
});

export default CreateEventTypeModal;

