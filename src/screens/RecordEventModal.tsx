import React, {useState, useEffect} from 'react';
import {
  Modal,
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Card, Text, Button, Input, theme} from '../design-system';
import StorageService from '../services/StorageService';
import {EventType} from '../types';

interface RecordEventModalProps {
  visible: boolean;
  onClose: () => void;
  onEventRecorded?: () => void;
}

const RecordEventModal: React.FC<RecordEventModalProps> = ({
  visible,
  onClose,
  onEventRecorded,
}) => {
  const [eventTypes, setEventTypes] = useState<EventType[]>([]);
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    loadEventTypes();
  }, []);

  useEffect(() => {
    if (!visible) {
      // Reset form when modal closes
      setSelectedType(null);
    }
  }, [visible]);

  const loadEventTypes = async () => {
    const types = await StorageService.getEventTypes();
    setEventTypes(types);
  };

  const handleRecord = async () => {
    if (selectedType) {
      try {
        const newEvent = {
          id: Date.now().toString(),
          typeId: selectedType,
          timestamp: Date.now(),
        };
        await StorageService.addEvent(newEvent);
        onEventRecorded?.();
        onClose();
      } catch (error) {
        console.error('Error recording event:', error);
      }
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}>
      <View style={styles.overlay}>
        <TouchableOpacity
          style={styles.backdrop}
          activeOpacity={1}
          onPress={onClose}
        />
        <View style={styles.safeAreaContainer}>
          <View style={styles.modalContainer}>
            <View style={styles.modalContent}>
              <View style={styles.handle} />
              <View style={styles.header}>
                <Text variant="heading">Record event</Text>
                
              </View>

              <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}>
                <View style={styles.eventTypesGrid}>
                  {eventTypes.map(type => (
                    <TouchableOpacity
                      key={type.id}
                      style={[
                        styles.eventTypeButton,
                        {
                          backgroundColor: type.color,
                          opacity: selectedType === type.id ? 1 : 0.7,
                          transform: [
                            {scale: selectedType === type.id ? 1.05 : 1},
                          ],
                        },
                      ]}
                      onPress={() => setSelectedType(type.id)}
                      activeOpacity={0.8}>
                      <Text
                        variant="body"
                        style={styles.eventTypeText}
                        bold>
                        {type.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </ScrollView>

              <View style={[styles.footerContainer, {paddingBottom: Math.max(insets.bottom, 16) + 16}]}>
                <View style={styles.footer}>
                  <Button
                    title="Cancel"
                    onPress={onClose}
                    variant="ghost"
                    size="medium"
                    style={styles.cancelButton}
                  />
                  <Button
                    title="Record"
                    onPress={handleRecord}
                    variant="primary"
                    size="large"
                    disabled={!selectedType}
                    style={styles.recordButton}
                  />
                </View>
              </View>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  backdrop: {
    flex: 1,
  },
  safeAreaContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    maxHeight: '85%',
  },
  modalContainer: {
    backgroundColor: theme.colors.surfaceElevated,
    borderTopLeftRadius: theme.borderRadius.xl,
    borderTopRightRadius: theme.borderRadius.xl,
    maxHeight: '100%',
    ...theme.shadows.lg,
  },
  modalContent: {
    flex: 1,
    flexDirection: 'column',
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: theme.colors.border,
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: theme.spacing.sm,
    marginBottom: theme.spacing.md,
  },
  header: {
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.md,
    flexShrink: 0,
  },
  scrollView: {
    flex: 1,
    minHeight: 0,
  },
  scrollContent: {
    padding: theme.spacing.lg,
  },
  eventTypesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  eventTypeButton: {
    width: '48%',
    aspectRatio: 1.2,
    borderRadius: theme.borderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.md,
    ...theme.shadows.md,
  },
  eventTypeText: {
    color: '#FFFFFF',
    fontSize: theme.typography.fontSize.lg,
  },
  footerContainer: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    flexShrink: 0, // Prevent footer from shrinking
  },
  footer: {
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.md,
    flexDirection: 'row',
    gap: theme.spacing.md,
  },
  cancelButton: {
    flex: 1,
  },
  recordButton: {
    flex: 1,
  },
});

export default RecordEventModal;

