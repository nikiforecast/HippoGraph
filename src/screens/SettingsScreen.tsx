import React, {useState, useEffect} from 'react';
import {View, StyleSheet, ScrollView, TouchableOpacity, Alert, Animated} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import Swipeable from 'react-native-gesture-handler/Swipeable';
import {Card, Text, theme, Tabs} from '../design-system';
import StorageService from '../services/StorageService';
import {EventType} from '../types';
import CreateEventTypeModal from './CreateEventTypeModal';

interface SettingsScreenProps {
  onBack?: () => void;
}

const SettingsScreen: React.FC<SettingsScreenProps> = ({onBack}) => {
  const [eventTypes, setEventTypes] = useState<EventType[]>([]);
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [editingEventType, setEditingEventType] = useState<EventType | undefined>(undefined);
  const [activeTab, setActiveTab] = useState<'preset' | 'custom'>('preset');

  useEffect(() => {
    loadEventTypes();
  }, []);

  const loadEventTypes = async () => {
    const types = await StorageService.getEventTypes();
    setEventTypes(types);
  };

  const handleEventTypeCreated = () => {
    loadEventTypes();
  };

  const handleDeleteEventType = async (typeId: string) => {
    Alert.alert(
      'Delete Event Type',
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
          <Text variant="heading">Settings</Text>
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
            <Text variant="subheading">Event types</Text>
            {activeTab === 'custom' && (
              <TouchableOpacity
                onPress={() => setCreateModalVisible(true)}
                style={styles.addButton}>
                <Text variant="label" color="primary">
                  + Add event type
                </Text>
              </TouchableOpacity>
            )}
          </View>

          <Tabs
            tabs={[
              {key: 'preset', label: 'Preset'},
              {key: 'custom', label: 'Custom'},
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
                    style={styles.eventTypeCard}
                    onPress={() => !type.isPreset && handleEditEventType(type)}>
                    <View style={styles.eventTypeRow}>
                      <View
                        style={[
                          styles.colorDot,
                          {backgroundColor: type.color},
                        ]}
                      />
                      {type.icon && (
                        <Text style={styles.emoji}>{type.icon}</Text>
                      )}
                      <Text variant="body" style={styles.eventTypeName}>
                        {type.name}
                      </Text>
                      {!type.isPreset && (
                        <Text style={styles.chevron}>›</Text>
                      )}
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
                  : 'No custom event types yet.\nTap "+ Add event type" to create one!'}
              </Text>
            </Card>
          )}
        </View>

        {/* Future settings sections can go here */}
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
    paddingHorizontal: theme.spacing.lg,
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
  addButton: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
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
  },
  colorDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    marginRight: theme.spacing.md,
  },
  emoji: {
    fontSize: 24,
    marginRight: theme.spacing.sm,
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
});

export default SettingsScreen;

