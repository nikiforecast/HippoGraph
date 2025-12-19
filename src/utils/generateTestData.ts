import StorageService from '../services/StorageService';
import {EventType, EventRecord} from '../types';

/**
 * Generates test event data for the past 3 months
 * Run this to populate your app with sample data for testing
 */
export const generateTestData = async () => {
  console.log('🚀 Starting test data generation...');

  // Get existing event types
  const eventTypes = await StorageService.getEventTypes();
  const enabledTypes = eventTypes.filter(type => !type.isPreset || type.isEnabled);

  if (enabledTypes.length === 0) {
    console.warn('⚠️ No enabled event types found. Please create some event types first.');
    return;
  }

  console.log(`📝 Found ${enabledTypes.length} event types to simulate`);

  // Generate events for the past 90 days
  const daysToGenerate = 90;
  const today = new Date();
  let totalEvents = 0;

  for (let daysAgo = 0; daysAgo < daysToGenerate; daysAgo++) {
    const date = new Date(today);
    date.setDate(date.getDate() - daysAgo);

    // Randomly decide how many events on this day (0-5 events per day)
    const eventsToday = Math.floor(Math.random() * 6);

    for (let i = 0; i < eventsToday; i++) {
      // Pick a random event type
      const eventType = enabledTypes[Math.floor(Math.random() * enabledTypes.length)];

      // Random time during the day
      const hour = Math.floor(Math.random() * 24);
      const minute = Math.floor(Math.random() * 60);
      date.setHours(hour, minute, 0, 0);

      // Generate values based on event type's valueConfigs
      const values: Record<string, any> = {};
      
      if (eventType.valueConfigs && eventType.valueConfigs.length > 0) {
        for (const config of eventType.valueConfigs) {
          values[config.id] = generateValueForConfig(config);
        }
      }

      // Random note (sometimes)
      const notes = [
        '',
        'Great session!',
        'Could be better',
        'Feeling good today',
        'Not my best',
        'Really enjoyed this',
        'Need to improve',
        'Perfect timing',
      ];
      const note = Math.random() > 0.6 ? notes[Math.floor(Math.random() * notes.length)] : undefined;

      // Create the event record
      const event: Omit<EventRecord, 'id'> = {
        typeId: eventType.id,
        timestamp: date.toISOString(),
        values,
        note,
      };

      await StorageService.addEventRecord(event);
      totalEvents++;
    }
  }

  console.log(`✅ Generated ${totalEvents} events across ${daysToGenerate} days`);
  console.log('🎉 Test data generation complete!');
};

/**
 * Generates a realistic value for a given value config
 */
function generateValueForConfig(config: any): any {
  switch (config.type) {
    case 'rating':
      // Random rating between 1-5 or 1-10
      if (config.ratingSubType === 'numbers') {
        return Math.floor(Math.random() * 10) + 1;
      } else if (config.ratingSubType === 'levels') {
        const levels = ['very_low', 'low', 'medium', 'high', 'very_high'];
        return levels[Math.floor(Math.random() * levels.length)];
      }
      return Math.floor(Math.random() * 5) + 1; // stars (1-5)

    case 'units':
      // Generate realistic values based on unit type
      switch (config.unitType) {
        case 'duration':
          if (config.specificUnit === 'hours') {
            return Math.floor(Math.random() * 3) + 0.5; // 0.5 - 3.5 hours
          } else if (config.specificUnit === 'minutes') {
            return Math.floor(Math.random() * 90) + 5; // 5-95 minutes
          } else {
            return Math.floor(Math.random() * 300) + 30; // 30-330 seconds
          }

        case 'volume':
          if (config.specificUnit === 'litres') {
            return (Math.random() * 2 + 0.5).toFixed(2); // 0.5 - 2.5 litres
          } else {
            return Math.floor(Math.random() * 500) + 100; // 100-600 ml
          }

        case 'distance':
          if (config.specificUnit === 'km') {
            return (Math.random() * 10 + 1).toFixed(2); // 1-11 km
          } else if (config.specificUnit === 'metres') {
            return Math.floor(Math.random() * 1000) + 100; // 100-1100 m
          } else if (config.specificUnit === 'miles') {
            return (Math.random() * 5 + 1).toFixed(2); // 1-6 miles
          } else {
            return Math.floor(Math.random() * 100) + 10; // 10-110 cm/inches
          }

        case 'weight':
          if (config.specificUnit === 'kg') {
            return (Math.random() * 20 + 50).toFixed(1); // 50-70 kg
          } else {
            return Math.floor(Math.random() * 50) + 100; // 100-150 lbs
          }

        case 'height':
          if (config.specificUnit === 'metric') {
            return Math.floor(Math.random() * 50) + 150; // 150-200 cm
          } else {
            return `${Math.floor(Math.random() * 2) + 5}'${Math.floor(Math.random() * 12)}"`; // 5'0" - 6'11"
          }

        default:
          return Math.floor(Math.random() * 100);
      }

    case 'size':
      const sizes = ['small', 'medium', 'large'];
      return sizes[Math.floor(Math.random() * sizes.length)];

    case 'traffic_lights':
      const colors = ['red', 'amber', 'green'];
      return colors[Math.floor(Math.random() * colors.length)];

    case 'custom':
      // Random custom value
      if (config.customValueConfig && config.customValueConfig.options.length > 0) {
        if (config.customValueConfig.multiSelect) {
          // Multi-select: randomly select 1-3 options
          const numToSelect = Math.min(
            Math.floor(Math.random() * 3) + 1,
            config.customValueConfig.options.length
          );
          const shuffled = [...config.customValueConfig.options].sort(() => Math.random() - 0.5);
          const selected = shuffled.slice(0, numToSelect).map(opt => opt.id);
          return selected.join(',');
        } else {
          // Single select: pick one random option
          const randomOption = config.customValueConfig.options[
            Math.floor(Math.random() * config.customValueConfig.options.length)
          ];
          return randomOption.id;
        }
      }
      return '';

    default:
      return Math.floor(Math.random() * 100);
  }
}

/**
 * Clears all test data (use with caution!)
 */
export const clearAllData = async () => {
  console.log('🗑️  Clearing all event records...');
  
  // This would need to be implemented in StorageService
  // For now, we can manually clear by getting all events and deleting them
  console.warn('⚠️ Clear function not fully implemented yet');
  console.log('To clear data, go to Settings > Event Types and disable/delete types');
};

