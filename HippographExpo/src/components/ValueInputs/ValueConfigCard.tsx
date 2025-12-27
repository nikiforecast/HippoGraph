import React from 'react';
import {View, StyleSheet, TouchableOpacity, TextInput} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {Card, Text, theme} from '../../design-system';
import {ValueConfig, VolumeUnit, DistanceUnit, WeightUnit, HeightUnit} from '../../types';
import {DurationValueInput} from './DurationValueInput';
import {DurationInput} from './DurationInput';
import {UnitValueInput} from './UnitValueInput';
import {RatingValueInput} from './RatingValueInput';
import {CustomValueInput} from './CustomValueInput';
import {TrafficLightsInput} from './TrafficLightsInput';
import {DistanceInput} from './DistanceInput';
import {NoteInput} from './NoteInput';
import {getShortUnitLabel} from '../../constants/unitConstants';

interface ValueConfigCardProps {
  config: ValueConfig;
  isRecordMode: boolean;
  isLastValue: boolean;
  hasValue: boolean;
  hasChanged: boolean;
  doneClicked: boolean;
  onDoneClick: () => void;
  // Value states
  durationValue?: {hours: string; minutes: string; seconds: string};
  unitValue?: string;
  ratingValue?: string;
  customValue?: string;
  textValue?: string;
  // Input mode (picker vs keyboard)
  inputMode?: 'picker' | 'keyboard';
  onInputModeToggle?: () => void;
  // Error state
  error?: boolean;
  // Value change handlers
  onDurationChange: (field: 'hours' | 'minutes' | 'seconds', value: string) => void;
  onUnitValueChange: (value: string) => void;
  onRatingValueChange: (value: string) => void;
  onCustomValueChange: (value: string) => void;
  onTextValueChange: (value: string) => void;
}

export const ValueConfigCard: React.FC<ValueConfigCardProps> = ({
  config,
  isRecordMode,
  isLastValue,
  hasValue,
  hasChanged,
  doneClicked,
  onDoneClick,
  durationValue,
  unitValue,
  ratingValue,
  customValue,
  textValue,
  inputMode = 'picker',
  onInputModeToggle,
  error = false,
  onDurationChange,
  onUnitValueChange,
  onRatingValueChange,
  onCustomValueChange,
  onTextValueChange,
}) => {
  const getLabel = () => {
    if (config.valueType === 'rating') {
      return 'Rating';
    } else if (config.valueType === 'units' && config.unitType === 'distance' && config.specificUnit) {
      // For distance, show "Distance (km)" or "Distance (m)" format
      let displayUnit: string;
      if (config.specificUnit === 'km') {
        displayUnit = 'km';
      } else if (config.specificUnit === 'miles') {
        displayUnit = 'mi';
      } else if (config.specificUnit === 'metres') {
        // Handle metres if it's used as a distance unit
        displayUnit = 'm';
      } else {
        // Fallback: try to get short unit label
        try {
          displayUnit = getShortUnitLabel('distance', config.specificUnit);
        } catch {
          displayUnit = config.specificUnit;
        }
      }
      return `Distance (${displayUnit})`;
    } else if (config.valueType === 'units' && config.label.includes('(')) {
      return config.label.split('(')[0].trim();
    }
    return config.label;
  };

  // Check if this is a single select custom value
  const isSingleSelect = config.valueType === 'custom' && 
    config.customValueConfig?.selectionType === 'single';

  const renderValueInput = () => {
    if (config.unitType === 'duration') {
      // In record mode, use the new DurationInput component (keyboard-based)
      if (isRecordMode) {
        return (
          <DurationInput
            hours={durationValue?.hours || ''}
            minutes={durationValue?.minutes || ''}
            seconds={durationValue?.seconds || ''}
            onHoursChange={(h) => onDurationChange('hours', h)}
            onMinutesChange={(m) => onDurationChange('minutes', m)}
            onSecondsChange={(s) => onDurationChange('seconds', s)}
            specificUnit={config.specificUnit as 'hours' | 'minutes' | 'seconds'}
          />
        );
      }
      
      // Non-record mode: use picker (keep existing DurationValueInput)
      return (
        <DurationValueInput
          config={config}
          value={durationValue}
          onHoursChange={(h) => onDurationChange('hours', h)}
          onMinutesChange={(m) => onDurationChange('minutes', m)}
          onSecondsChange={(s) => onDurationChange('seconds', s)}
        />
      );
    } else if (config.unitType && config.specificUnit) {
      // Pace is auto-calculated and read-only
      if (config.unitType === 'speed') {
        const formatSpeedValue = (value: string): string => {
          if (!value || value === '') return '';
          const minutes = parseFloat(value);
          if (isNaN(minutes) || minutes <= 0) return '';
          
          // Convert minutes to mm:ss format
          const wholeMinutes = Math.floor(minutes);
          const seconds = Math.round((minutes % 1) * 60);
          return `${wholeMinutes}:${seconds.toString().padStart(2, '0')}`;
        };
        
        // Get unit suffix for pace
        const paceUnitSuffix = config.specificUnit === 'min_per_mile' ? '/mile' : '/km';
        const formattedPace = formatSpeedValue(unitValue || '');
        
        return (
          <UnitValueInput
            config={config}
            unitType={config.unitType}
            specificUnit={config.specificUnit}
            currentValue={unitValue === '0' ? '' : (unitValue || '')}
            onValueChange={onUnitValueChange}
            isRecordMode={true}
            allowDecimals={true}
            decimalPlaces={2}
            placeholder="0:00"
            unitSuffix={paceUnitSuffix}
            disabled={true}
            displayValue={formattedPace}
          />
        );
      }
      
      // Unit value input - in record mode, always use DistanceInput component (no pickers)
      if (isRecordMode) {
        // Determine if decimals are allowed and how many decimal places
        const allowDecimals = config.unitType === 'distance' || 
                              config.unitType === 'weight' || 
                              config.unitType === 'measurements';
        const decimalPlaces = config.unitType === 'distance' ? 2 : 2; // All decimals use 2 places
        
        // Determine placeholder based on unit type
        const placeholder = allowDecimals ? '0.00' : '0';
        
        // Get unit suffix label
        const unitSuffix = getShortUnitLabel(config.unitType, config.specificUnit);
        
        return (
          <UnitValueInput
            config={config}
            unitType={config.unitType}
            specificUnit={config.specificUnit}
            currentValue={unitValue === '0' ? '' : (unitValue || '')}
            onValueChange={onUnitValueChange}
            isRecordMode={true}
            allowDecimals={allowDecimals}
            decimalPlaces={decimalPlaces}
            placeholder={placeholder}
            unitSuffix={unitSuffix}
          />
        );
      }
      
      // Non-record mode: use pickers
      return (
        <UnitValueInput
          config={config}
          unitType={config.unitType}
          specificUnit={config.specificUnit}
          currentValue={unitValue === '0' ? '' : (unitValue || '')}
          onValueChange={onUnitValueChange}
          isRecordMode={false}
        />
      );
    } else if (config.valueType === 'rating') {
      return (
        <RatingValueInput
          config={config}
          ratingSubType={config.ratingSubType || 'stars'}
          currentValue={ratingValue || ''}
          onValueChange={onRatingValueChange}
        />
      );
    } else if (config.valueType === 'traffic_lights') {
      return (
        <TrafficLightsInput
          value={textValue || ''}
          onChange={onTextValueChange}
        />
      );
    } else if (config.valueType === 'custom' && config.customValueConfig) {
      const selectionType = config.customValueConfig.selectionType;
      
      // Use DistanceInput for number type
      if (selectionType === 'number') {
        return (
          <DistanceInput
            value={customValue || ''}
            onChange={onCustomValueChange}
            placeholder="0"
            allowDecimals={false}
            decimalPlaces={0}
          />
        );
      }
      
      // Use NoteInput for text type (same component as Note card)
      if (selectionType === 'text') {
        return (
          <NoteInput
            value={customValue || ''}
            onChange={onCustomValueChange}
            placeholder={`Enter ${config.label.toLowerCase()}...`}
            label={config.label}
            embedded={true}
          />
        );
      }
      
      // Use CustomValueInput for single and multi select
      return (
        <CustomValueInput
          config={config}
          customConfig={config.customValueConfig}
          currentValue={customValue || ''}
          onValueChange={onCustomValueChange}
          label={config.label}
          onSelect={isRecordMode && isSingleSelect ? onDoneClick : undefined}
        />
      );
    } else {
      return (
        <TextInput
          style={styles.valueInput}
          value={textValue || ''}
          onChangeText={onTextValueChange}
          placeholder={`Enter ${config.label.toLowerCase()}...`}
          placeholderTextColor={theme.colors.textTertiary}
          keyboardType={config.valueType === 'units' ? 'numeric' : 'default'}
          returnKeyType="done"
        />
      );
    }
  };

  // Check if this is a speed/pace field (read-only, auto-calculated)
  const isSpeedField = config.unitType === 'speed';
  // No keyboard toggle needed - duration now always uses keyboard input in record mode
  const supportsKeyboardToggle = false;

  return (
    <View style={styles.valueConfigCardWrapper}>
      <Card padding="md" style={[
        styles.valueConfigCard,
        error && styles.valueConfigCardError
      ]}>
        <View style={styles.valueConfigCardHeader}>
          <Text variant="label" style={styles.unitTypeLabel}>
            {getLabel()}
          </Text>
          <View style={styles.headerRight}>
            {supportsKeyboardToggle && (
              <TouchableOpacity
                onPress={onInputModeToggle}
                activeOpacity={0.7}
                style={styles.keyboardToggleButton}>
                <Ionicons 
                  name={inputMode === 'keyboard' ? 'create-outline' : 'apps-outline'} 
                  size={20} 
                  color={theme.colors.textSecondary} 
                />
              </TouchableOpacity>
            )}
            {!isSpeedField && !isRecordMode && hasChanged && (
              <TouchableOpacity
                onPress={onDoneClick}
                activeOpacity={0.7}
                style={styles.doneButton}>
                <Text variant="body" bold color="primary">
                  {doneClicked ? '✓' : 'Done'}
                </Text>
              </TouchableOpacity>
            )}
            {!isSpeedField && isRecordMode && !isSingleSelect && (
              <TouchableOpacity
                onPress={onDoneClick}
                disabled={!hasValue}
                style={[
                  styles.doneButton,
                  !hasValue && styles.doneButtonDisabled,
                ]}>
                <Text 
                  variant="body" 
                  bold 
                  color={hasValue ? "primary" : "textTertiary"}>
                  {doneClicked ? '✓' : 'Done'}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
        <View style={styles.valueConfigInput}>
          {renderValueInput()}
        </View>
        {error && (
          <View style={styles.errorContainer}>
            <Text variant="body" color="error" style={styles.errorText}>
              This field is required
            </Text>
          </View>
        )}
      </Card>
    </View>
  );
};

const styles = StyleSheet.create({
  valueConfigCardWrapper: {
    marginBottom: theme.spacing.sm,
  },
  valueConfigCard: {
    marginBottom: 0,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  valueConfigCardError: {
    borderColor: theme.colors.error || '#FF3B30',
  },
  valueConfigCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  unitTypeLabel: {
    marginBottom: theme.spacing.sm,
  },
  doneButton: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
  },
  doneButtonDisabled: {
    opacity: 0.5,
  },
  valueConfigInput: {
    // No marginTop - spacing comes from valueConfigCardHeader marginBottom
  },
  errorContainer: {
    marginTop: theme.spacing.xs,
  },
  errorText: {
    fontSize: theme.typography.fontSize.sm,
  },
  valueInput: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    fontSize: theme.typography.fontSize.md,
    color: theme.colors.text,
    backgroundColor: theme.colors.surface,
    minHeight: 52,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  keyboardToggleButton: {
    padding: theme.spacing.xs,
  },
  durationKeyboardContainer: {
    width: '100%',
  },
  durationKeyboardRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  durationKeyboardField: {
    flex: 1,
  },
  durationLabel: {
    marginBottom: theme.spacing.xs,
  },
  durationInput: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    fontSize: theme.typography.fontSize.md,
    color: theme.colors.text,
    backgroundColor: theme.colors.surface,
    minHeight: 52,
    textAlign: 'center',
  },
  unitKeyboardContainer: {
    width: '100%',
    position: 'relative',
  },
  unitLabel: {
    position: 'absolute',
    right: theme.spacing.md,
    top: '50%',
    transform: [{translateY: -10}],
  },
});

