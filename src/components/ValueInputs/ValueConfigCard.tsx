import React from 'react';
import {View, StyleSheet, TouchableOpacity, TextInput} from 'react-native';
import {Card, Text, theme} from '../../design-system';
import {ValueConfig, VolumeUnit, DistanceUnit, WeightUnit, HeightUnit} from '../../types';
import {DurationValueInput} from './DurationValueInput';
import {UnitValueInput} from './UnitValueInput';
import {RatingValueInput} from './RatingValueInput';
import {CustomValueInput} from './CustomValueInput';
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
          const formattedTime = `${wholeMinutes}:${seconds.toString().padStart(2, '0')}`;
          
          // Add unit suffix
          if (config.specificUnit === 'min_per_mile') {
            return `${formattedTime} /mile`;
          }
          // Default to min_per_km
          return `${formattedTime} /km`;
        };
        
        return (
          <View style={styles.speedContainer}>
            <TextInput
              style={[styles.valueInput, styles.speedInput]}
              value={formatSpeedValue(unitValue || '')}
              editable={false}
              placeholder="Auto-calculated from distance and duration"
              placeholderTextColor={theme.colors.textTertiary}
            />
            <Text variant="caption" color="textSecondary" style={styles.speedNote}>
              Calculated automatically
            </Text>
          </View>
        );
      }
      return (
        <UnitValueInput
          config={config}
          unitType={config.unitType}
          specificUnit={config.specificUnit}
          currentValue={unitValue || '0'}
          onValueChange={onUnitValueChange}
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
    } else if (config.valueType === 'custom' && config.customValueConfig) {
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

  return (
    <View style={styles.valueConfigCardWrapper}>
      <Card padding="md" style={styles.valueConfigCard}>
        <View style={styles.valueConfigCardHeader}>
          <Text variant="label" style={styles.unitTypeLabel}>
            {getLabel()}
          </Text>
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
        <View style={styles.valueConfigInput}>
          {renderValueInput()}
        </View>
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
    marginTop: theme.spacing.xs,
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
  speedContainer: {
    width: '100%',
  },
  speedInput: {
    opacity: 0.7,
    backgroundColor: theme.colors.surfaceElevated,
  },
  speedNote: {
    marginTop: theme.spacing.xs,
  },
});

