import React, {useState, useEffect} from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
  ScrollView,
} from 'react-native';
import {BottomModal, Text, Button, theme} from '../design-system';
import StorageService from '../services/StorageService';
import {EventType, ValueType, UnitType, SpecificUnit, ValueConfig} from '../types';

interface CreateEventTypeModalProps {
  visible: boolean;
  onClose: () => void;
  onEventTypeCreated: () => void;
  eventType?: EventType; // Optional: if provided, modal is in edit mode
}

const COLORS = theme.colors.eventColors.slice(0, 6);

const VALUE_TYPES: {value: ValueType, label: string, description?: string}[] = [
  {value: 'none', label: 'None', description: 'No value tracking'},
  {value: 'units', label: 'Units', description: 'Measurable quantities'},
  {value: 'rating', label: 'Rating', description: 'Score out of 10'},
  {value: 'size', label: 'Size', description: 'Small, Medium, Large'},
  {value: 'traffic_lights', label: 'Traffic Lights', description: 'Red, Amber, Green'},
];

const UNIT_TYPES: {value: UnitType, label: string, icon?: string}[] = [
  {value: 'volume', label: 'Volume', icon: '🧪'},
  {value: 'duration', label: 'Duration', icon: '⏱️'},
  {value: 'distance', label: 'Distance', icon: '📏'},
  {value: 'weight', label: 'Weight', icon: '⚖️'},
  {value: 'height', label: 'Height', icon: '📐'},
];

// Specific units for each unit type
const SPECIFIC_UNITS: Record<UnitType, {value: SpecificUnit, label: string}[]> = {
  volume: [
    {value: 'ml', label: 'Millilitres (ml)'},
    {value: 'litres', label: 'Litres (L)'},
  ],
  duration: [
    {value: 'seconds', label: 'Seconds'},
    {value: 'minutes', label: 'Minutes'},
    {value: 'hours', label: 'Hours'},
  ],
  distance: [
    {value: 'cm', label: 'Centimetres (cm)'},
    {value: 'metres', label: 'Metres (m)'},
    {value: 'km', label: 'Kilometres (km)'},
    {value: 'inches', label: 'Inches (in)'},
    {value: 'feet', label: 'Feet (ft)'},
    {value: 'miles', label: 'Miles (mi)'},
  ],
  weight: [
    {value: 'kg', label: 'Kilograms (kg)'},
    {value: 'pounds', label: 'Pounds (lb)'},
  ],
  height: [
    {value: 'metric', label: 'Metric (cm/m)'},
    {value: 'imperial', label: 'Imperial (ft/in)'},
  ],
};

const CreateEventTypeModal: React.FC<CreateEventTypeModalProps> = ({
  visible,
  onClose,
  onEventTypeCreated,
  eventType,
}) => {
  const [formName, setFormName] = useState('');
  const [formColor, setFormColor] = useState(COLORS[0]);
  const [formEmoji, setFormEmoji] = useState('');
  const [valueConfigs, setValueConfigs] = useState<ValueConfig[]>([]);
  
  // State for adding/editing a value config
  const [isAddingValue, setIsAddingValue] = useState(false);
  const [editingValueId, setEditingValueId] = useState<string | null>(null);
  const [newValueType, setNewValueType] = useState<ValueType>('units');
  const [newUnitType, setNewUnitType] = useState<UnitType>('duration');
  const [newSpecificUnit, setNewSpecificUnit] = useState<SpecificUnit>('minutes');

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
      setValueConfigs(eventType.valueConfigs || []);
    } else {
      setFormName('');
      setFormColor(COLORS[0]);
      setFormEmoji('');
      setValueConfigs([]);
    }
    setIsAddingValue(false);
    setEditingValueId(null);
  }, [eventType, visible]);

  // When unit type changes in the value editor, reset specific unit
  useEffect(() => {
    if (newValueType === 'units' && newUnitType) {
      const firstUnit = SPECIFIC_UNITS[newUnitType]?.[0]?.value;
      if (firstUnit) {
        setNewSpecificUnit(firstUnit);
      }
    }
  }, [newUnitType]);

  const generateValueLabel = (valueType: ValueType, unitType?: UnitType, specificUnit?: SpecificUnit): string => {
    if (valueType === 'units' && unitType) {
      // Capitalize first letter
      const unitLabel = unitType.charAt(0).toUpperCase() + unitType.slice(1);
      if (specificUnit) {
        const specificUnitLabel = SPECIFIC_UNITS[unitType]?.find(u => u.value === specificUnit)?.label || specificUnit;
        return `${unitLabel} (${specificUnitLabel})`;
      }
      return unitLabel;
    }
    const typeLabel = VALUE_TYPES.find(vt => vt.value === valueType)?.label || valueType;
    return typeLabel;
  };

  const handleAddValue = () => {
    console.log('handleAddValue called');
    const label = generateValueLabel(newValueType, newUnitType, newSpecificUnit);
    console.log('Generated label:', label);

    const newConfig: ValueConfig = {
      id: Date.now().toString(),
      label,
      valueType: newValueType,
      unitType: newValueType === 'units' ? newUnitType : undefined,
      specificUnit: newValueType === 'units' ? newSpecificUnit : undefined,
    };
    console.log('New config:', newConfig);

    if (editingValueId) {
      // Update existing value config
      console.log('Updating existing value config:', editingValueId);
      setValueConfigs(prev => prev.map(vc => 
        vc.id === editingValueId ? {...newConfig, id: editingValueId} : vc
      ));
    } else {
      // Add new value config
      console.log('Adding new value config');
      setValueConfigs(prev => {
        const updated = [...prev, newConfig];
        console.log('Updated valueConfigs:', updated);
        return updated;
      });
    }

    // Reset form
    setNewValueType('units');
    setNewUnitType('duration');
    setNewSpecificUnit('minutes');
    setIsAddingValue(false);
    setEditingValueId(null);
  };

  const handleEditValue = (config: ValueConfig) => {
    setNewValueType(config.valueType);
    setNewUnitType(config.unitType || 'duration');
    setNewSpecificUnit(config.specificUnit || 'minutes');
    setEditingValueId(config.id);
    setIsAddingValue(true);
  };

  const handleDeleteValue = (id: string) => {
    setValueConfigs(prev => prev.filter(vc => vc.id !== id));
  };

  const handleCancelAddValue = () => {
    console.log('handleCancelAddValue called');
    setNewValueType('units');
    setNewUnitType('duration');
    setNewSpecificUnit('minutes');
    setIsAddingValue(false);
    setEditingValueId(null);
  };

  // Debug logging for isAddingValue state
  useEffect(() => {
    console.log('isAddingValue changed to:', isAddingValue);
  }, [isAddingValue]);

  // Debug logging for valueConfigs
  useEffect(() => {
    console.log('valueConfigs changed:', valueConfigs);
  }, [valueConfigs]);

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
          valueConfigs: valueConfigs.length > 0 ? valueConfigs : undefined,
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
          valueConfigs: valueConfigs.length > 0 ? valueConfigs : undefined,
        };
        await StorageService.addEventType(newEventType);
      }
      setFormName('');
      setFormColor(COLORS[0]);
      setFormEmoji('');
      setValueConfigs([]);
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
      <>
        <View style={styles.inputSection}>
          <Text variant="label" style={styles.inputLabel}>
            Name
          </Text>
        <View style={styles.nameEmojiRow}>
          <TextInput
            style={[styles.input, styles.nameInput]}
            value={formName}
            onChangeText={setFormName}
            placeholder="Enter event name"
            placeholderTextColor={theme.colors.textTertiary}
            autoFocus
          />
          <View style={styles.emojiInputWrapper}>
            <TextInput
              style={styles.emojiInputShort}
              value={formEmoji}
              onChangeText={setFormEmoji}
              placeholder=""
              maxLength={2}
              keyboardType="default"
            />
            {!formEmoji && (
              <Text style={styles.emojiPlaceholder}>🙂</Text>
            )}
          </View>
        </View>
      </View>

      {/* Values Section */}
      <View style={styles.inputSection}>
        <View style={styles.sectionHeader}>
          <View>
            <Text variant="label" style={styles.inputLabel}>
              Values to track (optional)
            </Text>
            <Text style={styles.sectionDescription}>
              Add mutliple values to record for each event
            </Text>
          </View>
        </View>

        {/* List of added values */}
        {valueConfigs.length > 0 && (
          <View style={styles.valueConfigList}>
            {valueConfigs.map(config => (
              <View key={config.id} style={styles.valueConfigCard}>
                <View style={styles.valueConfigInfo}>
                  <Text style={styles.valueConfigLabel}>{config.label}</Text>
                  <Text style={styles.valueConfigType}>
                    {config.valueType === 'units' && config.unitType && config.specificUnit
                      ? `${config.unitType} (${SPECIFIC_UNITS[config.unitType]?.find(u => u.value === config.specificUnit)?.label || config.specificUnit})`
                      : VALUE_TYPES.find(vt => vt.value === config.valueType)?.label}
                  </Text>
                </View>
                <View style={styles.valueConfigActions}>
                  <TouchableOpacity onPress={() => handleEditValue(config)} style={styles.actionButton}>
                    <Text style={styles.actionButtonText}>✏️</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => handleDeleteValue(config.id)} style={styles.actionButton}>
                    <Text style={styles.actionButtonText}>🗑️</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Add Value Button */}
        <TouchableOpacity 
          style={styles.addValueButton}
          onPress={() => {
            console.log('Add Value button pressed');
            setIsAddingValue(true);
          }}>
          <Text style={styles.addValueButtonText}>+ Add value</Text>
        </TouchableOpacity>
      </View>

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

        {/* Value Configuration Popover */}
        {isAddingValue && (
          <View style={styles.popoverOverlay}>
        <TouchableOpacity
          style={styles.popoverBackdrop}
          activeOpacity={1}
          onPress={handleCancelAddValue}
        />
        <View style={styles.popoverContent}>
          <ScrollView 
            style={styles.popoverScroll}
            showsVerticalScrollIndicator={false}>
            <Text variant="heading" style={styles.popoverTitle}>
              {editingValueId ? 'Edit value' : 'Add value'}
            </Text>
            <Text style={styles.popoverDescription}>
              Select the type of value to track
            </Text>

            {/* Value Type Selection */}
            <View style={styles.popoverSection}>
              <Text variant="label" style={styles.popoverLabel}>
                Value type
              </Text>
              <View style={styles.valueTypeGrid}>
                {VALUE_TYPES.filter(vt => vt.value !== 'none').map(vt => (
                  <TouchableOpacity
                    key={vt.value}
                    style={[
                      styles.valueTypeCard,
                      newValueType === vt.value && styles.valueTypeCardSelected,
                    ]}
                    onPress={() => setNewValueType(vt.value)}>
                    <Text 
                      style={[
                        styles.valueTypeCardTitle,
                        newValueType === vt.value && styles.valueTypeCardTitleSelected,
                      ]}>
                      {vt.label}
                    </Text>
                    {vt.description && (
                      <Text 
                        style={[
                          styles.valueTypeCardDescription,
                          newValueType === vt.value && styles.valueTypeCardDescriptionSelected,
                        ]}>
                        {vt.description}
                      </Text>
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Unit Category Selection (for Units value type) */}
            {newValueType === 'units' && (
              <>
                <View style={styles.popoverSection}>
                  <Text variant="label" style={styles.popoverLabel}>
                    Unit category
                  </Text>
                  <View style={styles.unitTypeGrid}>
                    {UNIT_TYPES.map(ut => (
                      <TouchableOpacity
                        key={ut.value}
                        style={[
                          styles.unitTypeOption,
                          newUnitType === ut.value && styles.unitTypeOptionSelected,
                        ]}
                        onPress={() => setNewUnitType(ut.value)}>
                        {ut.icon && (
                          <Text style={styles.unitTypeIcon}>{ut.icon}</Text>
                        )}
                        <Text 
                          style={[
                            styles.unitTypeText,
                            newUnitType === ut.value && styles.unitTypeTextSelected,
                          ]}>
                          {ut.label}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                {/* Specific Unit Selection */}
                <View style={styles.popoverSection}>
                  <Text variant="label" style={styles.popoverLabel}>
                    Specific unit
                  </Text>
                  <View style={styles.specificUnitGrid}>
                    {SPECIFIC_UNITS[newUnitType].map(su => (
                      <TouchableOpacity
                        key={su.value}
                        style={[
                          styles.specificUnitOption,
                          newSpecificUnit === su.value && styles.specificUnitOptionSelected,
                        ]}
                        onPress={() => setNewSpecificUnit(su.value)}>
                        <Text 
                          style={[
                            styles.specificUnitText,
                            newSpecificUnit === su.value && styles.specificUnitTextSelected,
                          ]}>
                          {su.label}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              </>
            )}
          </ScrollView>

          {/* Popover Actions */}
          <View style={styles.popoverActions}>
            <Button
              title="Cancel"
              onPress={handleCancelAddValue}
              variant="ghost"
              size="medium"
              style={{flex: 1}}
            />
            <Button
              title={editingValueId ? 'Save' : 'Add Value'}
              onPress={handleAddValue}
              variant="primary"
              size="medium"
              style={{flex: 1}}
            />
          </View>
        </View>
        </View>
        )}
      </>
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
  nameEmojiRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    alignItems: 'center',
  },
  nameInput: {
    flex: 1,
  },
  emojiInputWrapper: {
    position: 'relative',
    width: 60,
    height: 52,
  },
  emojiInputShort: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.md,
    fontSize: 28,
    color: theme.colors.text,
    backgroundColor: theme.colors.background,
    height: 52,
    width: 60,
    textAlign: 'center',
  },
  emojiPlaceholder: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    fontSize: 28,
    textAlign: 'center',
    lineHeight: 52,
    opacity: 0.3,
    pointerEvents: 'none',
  },
  valueTypeGrid: {
    gap: theme.spacing.sm,
    marginTop: theme.spacing.sm,
  },
  valueTypeCard: {
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 2,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    marginBottom: theme.spacing.xs,
  },
  valueTypeCardSelected: {
    backgroundColor: theme.colors.surfaceElevated,
    borderColor: theme.colors.primary,
  },
  valueTypeCardTitle: {
    fontSize: theme.typography.fontSize.md,
    color: theme.colors.text,
    fontWeight: theme.typography.fontWeight.semibold,
    marginBottom: theme.spacing.xs,
  },
  valueTypeCardTitleSelected: {
    color: theme.colors.primary,
  },
  valueTypeCardDescription: {
    fontSize: theme.typography.fontSize.sm,
    color: theme.colors.textSecondary,
  },
  valueTypeCardDescriptionSelected: {
    color: theme.colors.textSecondary,
  },
  unitTypeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.sm,
  },
  unitTypeOption: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 2,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  unitTypeOptionSelected: {
    backgroundColor: theme.colors.surfaceElevated,
    borderColor: theme.colors.primary,
  },
  unitTypeIcon: {
    fontSize: 20,
  },
  unitTypeText: {
    fontSize: theme.typography.fontSize.sm,
    color: theme.colors.text,
    fontWeight: theme.typography.fontWeight.medium,
  },
  unitTypeTextSelected: {
    color: theme.colors.primary,
    fontWeight: theme.typography.fontWeight.semibold,
  },
  specificUnitGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.sm,
  },
  specificUnitOption: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  specificUnitOptionSelected: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  specificUnitText: {
    fontSize: theme.typography.fontSize.sm,
    color: theme.colors.text,
  },
  specificUnitTextSelected: {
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
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: theme.spacing.sm,
  },
  sectionDescription: {
    fontSize: theme.typography.fontSize.sm,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.xs,
  },
  valueConfigList: {
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.md,
  },
  valueConfigCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: theme.spacing.md,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  valueConfigInfo: {
    flex: 1,
  },
  valueConfigLabel: {
    fontSize: theme.typography.fontSize.md,
    color: theme.colors.text,
    fontWeight: theme.typography.fontWeight.semibold,
    marginBottom: theme.spacing.xs,
  },
  valueConfigType: {
    fontSize: theme.typography.fontSize.sm,
    color: theme.colors.textSecondary,
  },
  valueConfigActions: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  actionButton: {
    padding: theme.spacing.xs,
  },
  actionButtonText: {
    fontSize: 18,
  },
  addValueButton: {
    padding: theme.spacing.md,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 2,
    borderColor: theme.colors.border,
    borderStyle: 'dashed',
    alignItems: 'center',
  },
  addValueButtonText: {
    fontSize: theme.typography.fontSize.md,
    color: theme.colors.primary,
    fontWeight: theme.typography.fontWeight.semibold,
  },
  popoverOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.lg,
    zIndex: 10000,
    elevation: 10000,
  },
  popoverBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  popoverContent: {
    width: '100%',
    maxWidth: 500,
    maxHeight: '80%',
    backgroundColor: theme.colors.surfaceElevated,
    borderRadius: theme.borderRadius.xl,
    ...theme.shadows.lg,
    overflow: 'hidden',
    zIndex: 10001,
    elevation: 10001,
  },
  popoverScroll: {
    maxHeight: '100%',
  },
  popoverTitle: {
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.lg,
    paddingBottom: theme.spacing.xs,
  },
  popoverDescription: {
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.md,
    fontSize: theme.typography.fontSize.sm,
    color: theme.colors.textSecondary,
  },
  popoverSection: {
    paddingHorizontal: theme.spacing.lg,
    marginBottom: theme.spacing.lg,
  },
  popoverLabel: {
    marginBottom: theme.spacing.sm,
  },
  popoverActions: {
    flexDirection: 'row',
    gap: theme.spacing.md,
    padding: theme.spacing.lg,
    paddingTop: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    backgroundColor: theme.colors.surfaceElevated,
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

