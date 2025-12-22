import React, {useState, useEffect} from 'react';
import {View, StyleSheet, ScrollView, TouchableOpacity, Alert, Animated, Switch, ActivityIndicator, TextInput} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import Swipeable from 'react-native-gesture-handler/Swipeable';
import {Card, Text, theme, Tabs, Button} from '../design-system';
import StorageService from '../services/StorageService';
import {EventType} from '../types';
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
});

export default SettingsScreen;

