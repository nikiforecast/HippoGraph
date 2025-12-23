import React, {useState, useEffect} from 'react';
import {View, StyleSheet, ScrollView, TouchableOpacity, Alert, Animated, Switch, ActivityIndicator, TextInput, Platform, Modal, Clipboard} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import Swipeable from 'react-native-gesture-handler/Swipeable';
import {Card, Text, theme, Tabs, Button} from '../design-system';
import StorageService from '../services/StorageService';
import {EventType, Event} from '../types';
import CreateEventTypeModal from './CreateEventTypeModal';

// Lazy load StravaService to avoid breaking app if native modules aren't available
let StravaService: any = null;
let StravaServiceLoadError: Error | null = null;

const loadStravaService = async () => {
  if (StravaServiceLoadError) {
    // Return mock service if we've already failed to load
    return {
      isConnected: async () => false,
      getAthlete: async () => null,
      getLastSync: async () => null,
      authenticate: async () => ({
        success: false,
        error: 'Strava integration requires native modules. The app needs to be rebuilt with native code. Run: npx expo run:ios',
      }),
      disconnect: async () => {},
      syncActivities: async () => ({synced: 0, errors: 0}),
    };
  }
  
  if (!StravaService) {
    try {
      StravaService = (await import('../services/StravaService')).default;
    } catch (error: any) {
      console.warn('StravaService not available:', error);
      StravaServiceLoadError = error;
      // Return a mock service that indicates it's not available
      return {
        isConnected: async () => false,
        getAthlete: async () => null,
        getLastSync: async () => null,
        authenticate: async () => ({
          success: false,
          error: 'Strava integration requires native modules. The app needs to be rebuilt with native code. Run: npx expo run:ios',
        }),
        authenticateWithCode: async () => ({
          success: false,
          error: 'Strava integration requires native modules.',
        }),
        disconnect: async () => {},
        syncActivities: async () => ({synced: 0, errors: 0}),
      };
    }
  }
  return StravaService;
};

interface SettingsScreenProps {
  onBack?: () => void;
}

const SettingsScreen: React.FC<SettingsScreenProps> = ({onBack}) => {
  const [eventTypes, setEventTypes] = useState<EventType[]>([]);
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [editingEventType, setEditingEventType] = useState<EventType | undefined>(undefined);
  const [activeTab, setActiveTab] = useState<'preset' | 'custom'>('custom');
  const [enabledEventTypes, setEnabledEventTypes] = useState<Set<string>>(new Set());
  const [stravaConnected, setStravaConnected] = useState(false);
  const [stravaAthlete, setStravaAthlete] = useState<any>(null);
  const [stravaLoading, setStravaLoading] = useState(false);
  const [stravaSyncing, setStravaSyncing] = useState(false);
  const [lastSync, setLastSync] = useState<number | null>(null);
  const [showCodeInput, setShowCodeInput] = useState(false);
  const [authCode, setAuthCode] = useState('');
  const [csvLoading, setCsvLoading] = useState(false);
  const [showCsvModal, setShowCsvModal] = useState(false);
  const [csvInput, setCsvInput] = useState('');

  useEffect(() => {
    loadEventTypes();
    loadEnabledEventTypes();
    checkStravaConnection();
  }, []);

  // Validate lastSync timestamp whenever it changes or component mounts
  useEffect(() => {
    if (lastSync) {
      const now = Date.now();
      if (lastSync > now) {
        console.warn(`Invalid future timestamp detected: ${new Date(lastSync).toISOString()} (now: ${new Date(now).toISOString()}), clearing it`);
        setLastSync(null);
        // Also clear it from storage
        loadStravaService().then(service => {
          if (service && service.clearLastSync) {
            service.clearLastSync().catch((err: any) => console.error('Error clearing last sync:', err));
          }
        }).catch((err: any) => console.error('Error loading Strava service:', err));
      }
    }
  }, [lastSync]);

  const checkStravaConnection = async () => {
    try {
      const service = await loadStravaService();
      if (!service) {
        // Service not available - native modules not loaded
        setStravaConnected(false);
        return;
      }
      const connected = await service.isConnected();
      setStravaConnected(connected);
      if (connected) {
        const athlete = await service.getAthlete();
        setStravaAthlete(athlete);
        const syncTime = await service.getLastSync();
        // getLastSync() now validates and clears invalid timestamps, so syncTime should be null if invalid
        // Also validate here as a safety check
        if (syncTime && syncTime > Date.now()) {
          console.warn('Invalid future timestamp detected in UI, clearing it');
          setLastSync(null);
          // Clear it from storage too
          if (service.clearLastSync) {
            await service.clearLastSync();
          }
        } else {
          setLastSync(syncTime);
        }
      }
    } catch (error: any) {
      console.error('Error checking Strava connection:', error);
      // If it's a native module error, don't show it as connected
      if (error?.message?.includes('native module') || error?.message?.includes('Cannot find native module')) {
        setStravaConnected(false);
      }
    }
  };

  const handleConnectStrava = async () => {
    setStravaLoading(true);
    try {
      const service = await loadStravaService();
      const result = await service.authenticate();
      if (result.success) {
        await checkStravaConnection();
        Alert.alert('Success', 'Successfully connected to Strava!');
        setShowCodeInput(false);
      } else if (result.needsManualCode) {
        // Show manual code entry UI
        setShowCodeInput(true);
        Alert.alert(
          'Enter authorization code',
          'After authorizing in Strava, you\'ll be redirected to a page with a code in the URL. Copy the code and paste it here.',
          [{text: 'OK'}]
        );
      } else {
        Alert.alert('Connection failed', result.error || 'Failed to connect to Strava');
      }
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to connect to Strava');
    } finally {
      setStravaLoading(false);
    }
  };

  const handleSubmitCode = async () => {
    if (!authCode.trim()) {
      Alert.alert('Error', 'Please enter the authorization code');
      return;
    }

    setStravaLoading(true);
    try {
      const service = await loadStravaService();
      const result = await service.authenticateWithCode(authCode);
      if (result.success) {
        await checkStravaConnection();
        Alert.alert('Success', 'Successfully connected to Strava!');
        setShowCodeInput(false);
        setAuthCode('');
      } else {
        Alert.alert('Connection failed', result.error || 'Failed to connect to Strava');
      }
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to connect to Strava');
    } finally {
      setStravaLoading(false);
    }
  };

  const handleDisconnectStrava = () => {
    Alert.alert(
      'Disconnect Strava',
      'Are you sure you want to disconnect your Strava account?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Disconnect',
          style: 'destructive',
          onPress: async () => {
            try {
              const service = await loadStravaService();
              await service.disconnect();
              setStravaConnected(false);
              setStravaAthlete(null);
              setLastSync(null);
              Alert.alert('Success', 'Disconnected from Strava');
            } catch (error: any) {
              Alert.alert('Error', error.message || 'Failed to disconnect');
            }
          },
        },
      ],
    );
  };

  const handleSyncStrava = async () => {
    setStravaSyncing(true);
    try {
      const service = await loadStravaService();
      const result = await service.syncActivities();
      await checkStravaConnection();
      await loadEventTypes(); // Reload event types in case new ones were created
      
      if (result.errors > 0) {
        Alert.alert(
          'Sync complete',
          `Synced ${result.synced} activities. ${result.errors} errors occurred.`,
        );
      } else {
        Alert.alert('Success', `Successfully synced ${result.synced} activities from Strava!`);
      }
    } catch (error: any) {
      Alert.alert('Sync failed', error.message || 'Failed to sync activities from Strava');
    } finally {
      setStravaSyncing(false);
    }
  };

  const formatLastSync = (timestamp: number | null): string => {
    if (!timestamp) return 'Never';
    
    // Convert to number if it's a string
    const ts = typeof timestamp === 'string' ? parseInt(timestamp, 10) : timestamp;
    if (isNaN(ts) || ts === 0) return 'Never';
    
    const now = Date.now();
    
    // Validate timestamp is not in the future
    if (ts > now) {
      console.warn(`formatLastSync: Future timestamp detected: ${ts} (${new Date(ts).toISOString()}), returning 'Never'`);
      // Clear it from state
      setLastSync(null);
      return 'Never';
    }
    
    const date = new Date(ts);
    const diffMs = now - ts;
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    return date.toLocaleDateString();
  };

  const loadEventTypes = async () => {
    const types = await StorageService.getEventTypes();
    setEventTypes(types);
  };

  const loadEnabledEventTypes = async () => {
    try {
      const types = await StorageService.getEventTypes();
      const enabled = await StorageService.getEnabledEventTypes();
      
      if (enabled !== null) {
        // Saved data exists - use it as-is to respect user's preferences
        // This preserves disabled states when user returns to the screen
        const enabledSet = new Set(enabled);
        setEnabledEventTypes(enabledSet);
      } else {
        // No saved data at all - first time, only enable Exercise and Water consumption by default
        const exerciseId = types.find(t => t.name === 'Exercise' && t.isPreset)?.id;
        const waterId = types.find(t => t.name === 'Water consumption' && t.isPreset)?.id;
        const defaultEnabledIds = [exerciseId, waterId].filter(Boolean) as string[];
        setEnabledEventTypes(new Set(defaultEnabledIds));
        await StorageService.saveEnabledEventTypes(defaultEnabledIds);
      }
    } catch (error) {
      console.error('Error loading enabled event types:', error);
    }
  };

  const toggleEventTypeEnabled = async (typeId: string) => {
    try {
      const newEnabled = new Set(enabledEventTypes);
      if (newEnabled.has(typeId)) {
        newEnabled.delete(typeId);
      } else {
        newEnabled.add(typeId);
      }
      
      // Save to storage
      const enabledArray = Array.from(newEnabled);
      await StorageService.saveEnabledEventTypes(enabledArray);
      
      // Update state
      setEnabledEventTypes(newEnabled);
    } catch (error) {
      console.error('Error toggling event type:', error);
    }
  };

  const handleEventTypeCreated = async () => {
    // Get the current type IDs before reloading
    const existingTypeIds = new Set(eventTypes.map(t => t.id));
    
    await loadEventTypes();
    const types = await StorageService.getEventTypes();
    const enabled = await StorageService.getEnabledEventTypes();
    
    // Get current enabled set
    const currentEnabled = enabled !== null ? new Set(enabled) : new Set<string>();
    
    // Only enable truly NEW types (types that didn't exist before)
    let hasNewTypes = false;
    types.forEach(type => {
      // Only enable if this is a NEW type (not in existingTypeIds) and not already enabled
      if (!existingTypeIds.has(type.id) && !currentEnabled.has(type.id)) {
        currentEnabled.add(type.id);
        hasNewTypes = true;
      }
    });
    
    setEnabledEventTypes(currentEnabled);
    
    // Save if we added new types
    if (hasNewTypes) {
      await StorageService.saveEnabledEventTypes(Array.from(currentEnabled));
    }
  };

  const handleDeleteEventType = async (typeId: string) => {
    Alert.alert(
      'Delete event type',
      'Are you sure? This will not delete recorded events, but they will show as "Unknown".',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const types = await StorageService.getEventTypes();
              const updatedTypes = types.filter(t => t.id !== typeId);
              await StorageService.saveEventTypes(updatedTypes);
              loadEventTypes();
            } catch (error) {
              console.error('Error deleting event type:', error);
            }
          },
        },
      ],
    );
  };

  const handleEditEventType = (type: EventType) => {
    setEditingEventType(type);
    setCreateModalVisible(true);
  };

  const handleModalClose = () => {
    setCreateModalVisible(false);
    setEditingEventType(undefined);
  };

  const handleClearAllData = () => {
    Alert.alert(
      'Clear all data',
      'This will permanently delete all your events, custom event types, and settings. This action cannot be undone.\n\nPreset event types will be restored to their default state.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Clear all',
          style: 'destructive',
          onPress: async () => {
            try {
              await StorageService.clearAllData();
              // Reload data
              await loadEventTypes();
              await loadEnabledEventTypes();
              Alert.alert('Success', 'All data has been cleared.');
            } catch (error) {
              console.error('Error clearing all data:', error);
              Alert.alert('Error', 'Failed to clear all data. Please try again.');
            }
          },
        },
      ],
    );
  };

  const generateCSVTemplate = () => {
    // Use tabs for better spreadsheet compatibility
    const headers = [
      'timestamp',
      'eventTypeId',
      'eventTypeName',
      'note',
      'values',
    ];
    
    const now = Date.now();
    const exampleRows: string[] = [];
    
    if (eventTypes.length === 0) {
      exampleRows.push(`${now}\tCREATE_EVENT_TYPES_FIRST\tExample\tCreate event types first in Settings\t`);
      exampleRows.push('');
      exampleRows.push('You must create at least one event type before importing events.');
      return [headers.join('\t'), ...exampleRows].join('\n');
    }
    
    // Create ONE example row for EACH event type
    eventTypes.forEach((eventType, index) => {
      const hoursAgo = index * 3600000; // Spread examples across hours
      const timestamp = now - hoursAgo;
      
      // Check if this event type has value configs
      const ratingConfig = eventType.valueConfigs?.find(vc => vc.valueType === 'rating');
      const unitConfig = eventType.valueConfigs?.find(vc => vc.valueType === 'units');
      
      let valueExample = '';
      if (ratingConfig) {
        // Example with rating value
        valueExample = `{"${ratingConfig.id}":4}`;
      } else if (unitConfig) {
        // Example with unit value  
        valueExample = `{"${unitConfig.id}":5.2}`;
      }
      // else: leave empty for simple events
      
      exampleRows.push(`${timestamp}\t${eventType.id}\t${eventType.name}\tExample note for ${eventType.name}\t${valueExample}`);
    });
    
    exampleRows.push('');
    exampleRows.push('--- INSTRUCTIONS ---');
    exampleRows.push('1. Each row above is an example event for each of your event types');
    exampleRows.push('2. Copy the rows you want, modify the timestamp/note/values as needed');
    exampleRows.push('3. To generate timestamps: in Excel/Sheets use =(NOW()-DAYS_AGO)*86400000');
    exampleRows.push('4. DO NOT change the eventTypeId column - these IDs MUST match exactly');
    exampleRows.push('5. Values column: use JSON format {"valueConfigId":number} or leave empty');
    exampleRows.push('6. Select all your data rows (including headers) and paste into the app');
    
    return [headers.join('\t'), ...exampleRows].join('\n');
  };

  const handleDownloadTemplate = async () => {
    try {
      setCsvLoading(true);
      const csvContent = generateCSVTemplate();
      
      // Copy to clipboard (works in Expo Go)
      Clipboard.setString(csvContent);
      
      Alert.alert(
        'Template copied!',
        'Template copied to clipboard!\n\n1. Open Excel, Google Sheets, or Numbers\n2. Select cell A1\n3. Paste (Cmd+V)\n4. Data will split into columns\n5. Add your events (one per row)\n6. Select all cells with data\n7. Copy\n8. Use "Paste CSV" button to import',
        [{text: 'Got it'}]
      );
    } catch (error) {
      console.error('Error copying template:', error);
      Alert.alert('Error', 'Failed to copy template to clipboard. Please try again.');
    } finally {
      setCsvLoading(false);
    }
  };

  const parseCSV = (csvText: string): any[] => {
    const lines = csvText.split('\n').filter(line => line.trim());
    if (lines.length < 2) {
      throw new Error('CSV file is empty or invalid');
    }
    
    // Detect separator (tab or comma)
    const separator = lines[0].includes('\t') ? '\t' : ',';
    
    const headers = lines[0].split(separator).map(h => h.trim().replace(/^"|"$/g, ''));
    const rows: any[] = [];
    
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i];
      
      if (separator === '\t') {
        // Simple tab-separated parsing
        const values = line.split('\t');
        const row: any = {};
        headers.forEach((header, index) => {
          row[header] = (values[index] || '').trim();
        });
        rows.push(row);
      } else {
        // CSV parsing with quote handling
        const values: string[] = [];
        let currentValue = '';
        let insideQuotes = false;
        
        for (let j = 0; j < line.length; j++) {
          const char = line[j];
          
          if (char === '"') {
            insideQuotes = !insideQuotes;
          } else if (char === ',' && !insideQuotes) {
            values.push(currentValue.trim());
            currentValue = '';
          } else {
            currentValue += char;
          }
        }
        values.push(currentValue.trim());
        
        const row: any = {};
        headers.forEach((header, index) => {
          let value = values[index] || '';
          value = value.replace(/^"|"$/g, '');
          row[header] = value;
        });
        
        rows.push(row);
      }
    }
    
    return rows;
  };

  const handleUploadCSV = () => {
    setShowCsvModal(true);
  };

  const handleImportCSV = async () => {
    if (!csvInput.trim()) {
      Alert.alert('Error', 'Please paste CSV content');
      return;
    }

    try {
      setCsvLoading(true);
      
      const rows = parseCSV(csvInput);
      
      if (rows.length === 0) {
        Alert.alert('Error', 'No valid data found in CSV');
        setCsvLoading(false);
        return;
      }
      
      // Get valid event type IDs
      const validEventTypeIds = new Set(eventTypes.map(et => et.id));
      
      // #region agent log
      fetch('http://127.0.0.1:7243/ingest/4b07504c-5d8f-47b9-9099-eb50a0bb998a',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'SettingsScreen.tsx:580',message:'CSV import started',data:{totalRows:rows.length,validEventTypeIds:Array.from(validEventTypeIds)},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'A,C'})}).catch(()=>{});
      // #endregion
      
      // Validate and import events
      let imported = 0;
      let errors = 0;
      let invalidTypeIds: string[] = [];
      
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        try {
          const timestamp = parseInt(row.timestamp);
          if (isNaN(timestamp)) {
            console.warn('Skipping row - invalid timestamp:', row);
            errors++;
            continue;
          }
          
          // Validate event type ID
          if (!row.eventTypeId || !validEventTypeIds.has(row.eventTypeId)) {
            // #region agent log
            fetch('http://127.0.0.1:7243/ingest/4b07504c-5d8f-47b9-9099-eb50a0bb998a',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'SettingsScreen.tsx:605',message:'Row rejected - invalid typeId',data:{rowIndex:i,eventTypeId:row.eventTypeId,hasTypeId:!!row.eventTypeId,isValid:validEventTypeIds.has(row.eventTypeId)},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'A,C'})}).catch(()=>{});
            // #endregion
            console.warn('Skipping row - invalid eventTypeId:', row.eventTypeId);
            if (row.eventTypeId && !invalidTypeIds.includes(row.eventTypeId)) {
              invalidTypeIds.push(row.eventTypeId);
            }
            errors++;
            continue;
          }
          
          const event: Event = {
            id: `${Date.now()}_${i}_${Math.random().toString(36).substr(2, 9)}`,
            typeId: row.eventTypeId,
            timestamp,
            note: row.note || undefined,
            values: row.values && row.values.trim() ? JSON.parse(row.values) : undefined,
          };
          
          console.log('Importing event:', event.id, event.typeId, new Date(event.timestamp).toLocaleString());
          await StorageService.addEvent(event);
          // #region agent log
          fetch('http://127.0.0.1:7243/ingest/4b07504c-5d8f-47b9-9099-eb50a0bb998a',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'SettingsScreen.tsx:620',message:'Event imported successfully',data:{eventId:event.id,typeId:event.typeId,timestamp:event.timestamp,hasValues:!!event.values},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'C,D'})}).catch(()=>{});
          // #endregion
          imported++;
          
          // Small delay to ensure unique IDs
          if (i < rows.length - 1) {
            await new Promise(resolve => setTimeout(resolve, 1));
          }
        } catch (error) {
          console.error('Error importing row:', row, error);
          errors++;
        }
      }
      
      console.log(`CSV Import complete: ${imported} imported, ${errors} errors`);
      
      setShowCsvModal(false);
      setCsvInput('');
      
      let message = `Successfully imported ${imported} event${imported !== 1 ? 's' : ''}`;
      if (errors > 0) {
        message += `\n\n${errors} row${errors !== 1 ? 's' : ''} skipped due to errors.`;
      }
      if (invalidTypeIds.length > 0) {
        message += `\n\nInvalid event type IDs found:\n${invalidTypeIds.join(', ')}`;
        message += `\n\nUse "Copy template" to get valid IDs for your event types.`;
      }
      if (imported > 0) {
        message += '\n\nGo to the Events tab to see your imported events.';
      }
      
      Alert.alert('Import complete', message, [{text: 'OK'}]);
      
    } catch (error) {
      console.error('Error importing CSV:', error);
      Alert.alert('Error', 'Failed to import CSV. Please check the format and try again.');
    } finally {
      setCsvLoading(false);
    }
  };

  // Filter event types based on active tab
  const filteredEventTypes = eventTypes.filter(type => {
    if (activeTab === 'preset') {
      return type.isPreset === true;
    } else {
      return !type.isPreset; // Custom types (isPreset is false or undefined)
    }
  });

  const renderRightActions = (
    progress: Animated.AnimatedInterpolation<number>,
    dragX: Animated.AnimatedInterpolation<number>,
    type: EventType,
  ) => {
    // Don't show delete for preset types
    if (type.isPreset) {
      return null;
    }

    const trans = dragX.interpolate({
      inputRange: [-100, 0],
      outputRange: [0, 100],
      extrapolate: 'clamp',
    });

    return (
      <Animated.View
        style={[
          styles.deleteButtonContainer,
          {
            transform: [{translateX: trans}],
          },
        ]}>
        <TouchableOpacity
          style={styles.deleteButton}
          onPress={() => handleDeleteEventType(type.id)}>
          <Text style={styles.deleteButtonText}>Delete</Text>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <GestureHandlerRootView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text variant="heading">Event settings</Text>
          <Text variant="body" color="textSecondary">
            Manage your event types
          </Text>
        </View>
        {onBack && (
          <TouchableOpacity onPress={onBack} style={styles.backButton}>
            <Text style={styles.backButtonText}>✕</Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
        {/* Event Types Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
          </View>

          <Tabs
            tabs={[
              {key: 'custom', label: 'Custom'},
              {key: 'preset', label: 'Preset'},
            ]}
            activeTab={activeTab}
            onTabChange={(key) => setActiveTab(key as 'preset' | 'custom')}
            style={styles.tabs}
          />

          {filteredEventTypes.length > 0 ? (
            <View style={styles.eventTypesList}>
              {filteredEventTypes.map(type => (
                <Swipeable
                  key={type.id}
                  renderRightActions={(progress, dragX) =>
                    renderRightActions(progress, dragX, type)
                  }
                  overshootRight={false}
                  friction={1.5}
                  rightThreshold={40}>
                  <Card 
                    padding="md" 
                    style={styles.eventTypeCard}>
                    <View style={styles.eventTypeRow}>
                      {/* Left side - Toggle and info */}
                      <TouchableOpacity
                        style={styles.leftArea}
                        onPress={() => toggleEventTypeEnabled(type.id)}
                        activeOpacity={0.7}>
                        <Switch
                          value={enabledEventTypes.has(type.id)}
                          onValueChange={() => toggleEventTypeEnabled(type.id)}
                          trackColor={{
                            false: theme.colors.border,
                            true: type.color,
                          }}
                          thumbColor="#FFFFFF"
                          ios_backgroundColor={theme.colors.border}
                        />
                        {type.icon && (
                          <Text style={styles.emoji}>{type.icon}</Text>
                        )}
                        <Text variant="body" style={styles.eventTypeName}>
                          {type.name}
                        </Text>
                      </TouchableOpacity>

                      {/* Right side - Edit/Info area */}
                      <TouchableOpacity
                        style={styles.editArea}
                        onPress={() => handleEditEventType(type)}
                        activeOpacity={0.7}>
                        <Text style={styles.chevron}>›</Text>
                      </TouchableOpacity>
                    </View>
                  </Card>
                </Swipeable>
              ))}
            </View>
          ) : (
            <Card padding="lg" style={styles.emptyCard}>
              <Text variant="body" color="textSecondary" style={styles.emptyText}>
                {activeTab === 'preset' 
                  ? 'No preset event types yet.' 
                  : 'No custom event types yet.\nTap the button below to create one!'}
              </Text>
            </Card>
          )}

          {activeTab === 'custom' && (
            <Button
              title="+ Add event type"
              onPress={() => setCreateModalVisible(true)}
              variant="dashed"
              size="medium"
              fullWidth
              style={styles.addEventTypeButton}
            />
          )}
        </View>

        {/* Strava Integration Section */}
        <View style={styles.section}>
          <Text variant="label" style={styles.sectionTitle}>
            Strava integration
          </Text>
          <Card padding="md" style={styles.appSettingsCard}>
            {stravaConnected ? (
              <>
                {stravaAthlete && (
                  <View style={styles.stravaInfo}>
                    <Text variant="body" style={styles.stravaName}>
                      Connected as {stravaAthlete.firstname} {stravaAthlete.lastname}
                    </Text>
                    <Text variant="body" color="textSecondary" style={styles.stravaLastSync}>
                      Last synced: {formatLastSync(lastSync)}
                    </Text>
                  </View>
                )}
                <View style={styles.stravaActions}>
                  <Button
                    title={stravaSyncing ? 'Syncing...' : 'Sync activities'}
                    onPress={handleSyncStrava}
                    variant="primary"
                    size="medium"
                    disabled={stravaSyncing}
                    style={styles.stravaButton}
                  />
                  <Button
                    title="Disconnect"
                    onPress={handleDisconnectStrava}
                    variant="outline"
                    size="medium"
                    style={styles.stravaButton}
                  />
                </View>
              </>
            ) : (
              <View style={styles.stravaConnect}>
                <Text variant="body" color="textSecondary" style={styles.stravaDescription}>
                  Connect your Strava account to automatically sync running and cycling activities
                </Text>
                {!showCodeInput ? (
                  <Button
                    title={stravaLoading ? 'Connecting...' : 'Connect Strava'}
                    onPress={handleConnectStrava}
                    variant="primary"
                    size="medium"
                    disabled={stravaLoading}
                    fullWidth
                    style={styles.stravaButton}
                  />
                ) : (
                  <View style={styles.codeInputContainer}>
                    <Text variant="body" color="textSecondary" style={styles.codeInstructions}>
                      After authorizing in Strava, copy the code from the URL (the part after "code=") and paste it here:
                    </Text>
                    <TextInput
                      style={styles.codeInput}
                      value={authCode}
                      onChangeText={setAuthCode}
                      placeholder="Paste authorization code here"
                      placeholderTextColor={theme.colors.textTertiary}
                      autoCapitalize="none"
                      autoCorrect={false}
                    />
                    <View style={styles.codeButtons}>
                      <Button
                        title="Cancel"
                        onPress={() => {
                          setShowCodeInput(false);
                          setAuthCode('');
                        }}
                        variant="outline"
                        size="medium"
                        style={styles.codeButton}
                      />
                      <Button
                        title={stravaLoading ? 'Connecting...' : 'Submit code'}
                        onPress={handleSubmitCode}
                        variant="primary"
                        size="medium"
                        disabled={stravaLoading || !authCode.trim()}
                        style={styles.codeButton}
                      />
                    </View>
                  </View>
                )}
              </View>
            )}
          </Card>
        </View>

        {/* CSV Import/Export Section */}
        <View style={styles.section}>
          <Text variant="label" style={styles.sectionTitle}>
            Import / Export events
          </Text>
          <Card padding="md" style={styles.appSettingsCard}>
            <View style={styles.csvContainer}>
              <Text variant="body" color="textSecondary" style={styles.csvDescription}>
                Copy template to clipboard and paste into a spreadsheet. The template includes examples showing how to format values (e.g., ratings, measurements).
              </Text>
              <Text variant="body" color="textSecondary" style={[styles.csvDescription, {fontSize: 11, marginTop: 4, fontStyle: 'italic'}]}>
                Tip: For the values column, use JSON format like {`{"quality":4}`} for a rating of 4, or leave empty for simple events.
              </Text>
              <View style={styles.csvActions}>
                <Button
                  title={csvLoading ? 'Processing...' : 'Copy template'}
                  onPress={handleDownloadTemplate}
                  variant="outline"
                  size="medium"
                  disabled={csvLoading}
                  style={styles.csvButton}
                />
                <Button
                  title={csvLoading ? 'Processing...' : 'Paste CSV'}
                  onPress={handleUploadCSV}
                  variant="primary"
                  size="medium"
                  disabled={csvLoading}
                  style={styles.csvButton}
                />
              </View>
            </View>
          </Card>
        </View>

        {/* App Settings Section */}
        <View style={styles.section}>
          <Text variant="label" style={styles.sectionTitle}>
            App settings
          </Text>
          <Card padding="md" style={styles.appSettingsCard}>
            <TouchableOpacity
              style={styles.appSettingsRow}
              onPress={handleClearAllData}
              activeOpacity={0.7}>
              <View style={styles.appSettingsLeft}>
                <Text variant="body" style={styles.appSettingsLabel}>
                  Clear all data
                </Text>
                <Text variant="body" color="textSecondary" style={styles.appSettingsDescription}>
                  Delete all events, event types, and settings
                </Text>
              </View>
              <Text style={styles.chevron}>›</Text>
            </TouchableOpacity>
          </Card>
        </View>
      </ScrollView>

      <CreateEventTypeModal
        visible={createModalVisible}
        onClose={handleModalClose}
        onEventTypeCreated={handleEventTypeCreated}
        eventType={editingEventType}
      />

      {/* CSV Import Modal */}
      <Modal
        visible={showCsvModal}
        animationType="slide"
        presentationStyle="pageSheet">
        <SafeAreaView style={styles.csvModalContainer}>
          <View style={styles.csvModalHeader}>
            <Text variant="heading">Import CSV</Text>
            <TouchableOpacity onPress={() => {
              setShowCsvModal(false);
              setCsvInput('');
            }}>
              <Text style={styles.close}>✕</Text>
            </TouchableOpacity>
          </View>
          <ScrollView style={styles.csvModalContent}>
            <Text variant="body" color="textSecondary" style={styles.csvModalInstructions}>
              After editing in a spreadsheet:{'\n'}
              1. Select all cells with data{'\n'}
              2. Copy (Cmd+C){'\n'}
              3. Paste below{'\n\n'}
              <Text style={{fontWeight: '600'}}>Values column format (JSON):</Text>{'\n'}
              • Single value: {`{"quality":4}`}{'\n'}
              • Multiple: {`{"distance":5.2,"duration":30}`}{'\n'}
              • Leave empty if not needed
            </Text>
            <TextInput
              style={styles.csvTextInput}
              value={csvInput}
              onChangeText={setCsvInput}
              placeholder="Paste CSV content here..."
              placeholderTextColor={theme.colors.textTertiary}
              multiline
              numberOfLines={10}
              textAlignVertical="top"
            />
            <View style={styles.csvModalActions}>
              <Button
                title="Cancel"
                onPress={() => {
                  setShowCsvModal(false);
                  setCsvInput('');
                }}
                variant="outline"
                size="medium"
                style={styles.csvModalButton}
              />
              <Button
                title={csvLoading ? 'Importing...' : 'Import'}
                onPress={handleImportCSV}
                variant="primary"
                size="medium"
                disabled={csvLoading || !csvInput.trim()}
                style={styles.csvModalButton}
              />
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </GestureHandlerRootView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.surface,
  },
  container: {
    flex: 1,
    backgroundColor: theme.colors.surface,
  },
  header: {
    padding: theme.spacing.lg,
    paddingBottom: theme.spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.surfaceElevated,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  backButtonText: {
    fontSize: 24,
    color: theme.colors.text,
    lineHeight: 24,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: theme.spacing.md,
    paddingBottom: theme.spacing.xl,
  },
  section: {
    marginBottom: theme.spacing.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  addEventTypeButton: {
    marginTop: theme.spacing.lg,
  },
  tabs: {
    marginBottom: theme.spacing.md,
  },
  eventTypesList: {
    gap: theme.spacing.sm,
  },
  eventTypeCard: {
    marginBottom: theme.spacing.sm,
  },
  eventTypeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  leftArea: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: theme.spacing.md,
  },
  editArea: {
    paddingLeft: theme.spacing.md,
    paddingRight: theme.spacing.sm,
    paddingVertical: theme.spacing.md,
    minWidth: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: {
    fontSize: 24,
    lineHeight: 28,
  },
  eventTypeName: {
    flex: 1,
  },
  chevron: {
    fontSize: 24,
    color: theme.colors.textTertiary,
    fontWeight: '300',
  },
  deleteButtonContainer: {
    justifyContent: 'center',
    alignItems: 'flex-end',
    marginBottom: theme.spacing.sm,
    marginRight: theme.spacing.md,
    marginLeft: theme.spacing.sm,
  },
  deleteButton: {
    backgroundColor: theme.colors.error,
    justifyContent: 'center',
    alignItems: 'center',
    width: 100,
    height: '100%',
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.md,
  },
  deleteButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: theme.typography.fontSize.md,
  },
  emptyCard: {
    marginTop: theme.spacing.sm,
  },
  emptyText: {
    textAlign: 'center',
  },
  sectionTitle: {
    marginBottom: theme.spacing.md,
    marginTop: theme.spacing.lg,
    fontSize: theme.typography.fontSize.md,
  },
  appSettingsCard: {
    marginBottom: 0,
  },
  appSettingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  appSettingsLeft: {
    flex: 1,
  },
  appSettingsLabel: {
    marginBottom: theme.spacing.xs,
  },
  appSettingsDescription: {
    fontSize: theme.typography.fontSize.sm,
  },
  stravaInfo: {
    marginBottom: theme.spacing.md,
  },
  stravaName: {
    marginBottom: theme.spacing.xs,
  },
  stravaLastSync: {
    fontSize: theme.typography.fontSize.sm,
  },
  stravaActions: {
    gap: theme.spacing.sm,
  },
  stravaConnect: {
    gap: theme.spacing.md,
  },
  stravaDescription: {
    marginBottom: theme.spacing.sm,
    fontSize: theme.typography.fontSize.sm,
  },
  stravaButton: {
    marginTop: theme.spacing.xs,
  },
  codeInputContainer: {
    gap: theme.spacing.md,
    marginTop: theme.spacing.sm,
  },
  codeInstructions: {
    fontSize: theme.typography.fontSize.sm,
    marginBottom: theme.spacing.xs,
  },
  codeInput: {
    backgroundColor: theme.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    fontSize: theme.typography.fontSize.md,
    color: theme.colors.text,
  },
  codeButtons: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  codeButton: {
    flex: 1,
  },
  csvContainer: {
    gap: theme.spacing.md,
  },
  csvDescription: {
    fontSize: theme.typography.fontSize.sm,
  },
  csvActions: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  csvButton: {
    flex: 1,
  },
  csvModalContainer: {
    flex: 1,
    backgroundColor: theme.colors.surface,
  },
  csvModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: theme.spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  close: {
    fontSize: 24,
    color: theme.colors.text,
    lineHeight: 24,
  },
  csvModalContent: {
    flex: 1,
    padding: theme.spacing.lg,
  },
  csvModalInstructions: {
    fontSize: theme.typography.fontSize.sm,
    marginBottom: theme.spacing.md,
  },
  csvTextInput: {
    backgroundColor: theme.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    fontSize: theme.typography.fontSize.md,
    color: theme.colors.text,
    minHeight: 200,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  csvModalActions: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.lg,
  },
  csvModalButton: {
    flex: 1,
  },
});

export default SettingsScreen;

