import React, {useState, useEffect} from 'react';
import {
  Modal,
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Card, Text, Button, Input, theme} from '../design-system';

interface EventType {
  id: string;
  name: string;
  color: string;
}

interface RecordEventModalProps {
  visible: boolean;
  onClose: () => void;
}

const RecordEventModal: React.FC<RecordEventModalProps> = ({
  visible,
  onClose,
}) => {
  const [eventTypes, setEventTypes] = useState<EventType[]>([]);
  const [selectedType, setSelectedType] = useState<string | null>(null);

  useEffect(() => {
    // TODO: Load event types from storage
    const mockTypes: EventType[] = [
      {id: '1', name: 'Headache', color: theme.colors.eventColors[0]},
      {id: '2', name: 'Exercise', color: theme.colors.eventColors[1]},
      {id: '3', name: 'Sleep', color: theme.colors.eventColors[2]},
      {id: '4', name: 'Mood', color: theme.colors.eventColors[3]},
    ];
    setEventTypes(mockTypes);
  }, []);

  const handleRecord = () => {
    if (selectedType) {
      // TODO: Save event to storage
      console.log('Recording event:', selectedType);
      onClose();
      setSelectedType(null);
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
        <View style={styles.modalContainer}>
          <SafeAreaView edges={['bottom']} style={styles.modalContent}>
            <View style={styles.handle} />
            <View style={styles.header}>
              <Text variant="heading">Record event</Text>
              <Text variant="body" color="textSecondary">
                Select an event type
              </Text>
            </View>

            <ScrollView
              style={styles.scrollView}
              contentContainerStyle={styles.scrollContent}>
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

            <View style={styles.footer}>
              <Button
                title="Record"
                onPress={handleRecord}
                variant="primary"
                size="large"
                fullWidth
                disabled={!selectedType}
              />
              <Button
                title="Cancel"
                onPress={onClose}
                variant="ghost"
                size="medium"
                fullWidth
                style={styles.cancelButton}
              />
            </View>
          </SafeAreaView>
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
  modalContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: theme.colors.surfaceElevated,
    borderTopLeftRadius: theme.borderRadius.xl,
    borderTopRightRadius: theme.borderRadius.xl,
    maxHeight: '80%',
    ...theme.shadows.lg,
  },
  modalContent: {
    flex: 1,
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
  },
  scrollView: {
    flex: 1,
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
  footer: {
    padding: theme.spacing.lg,
    paddingTop: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  cancelButton: {
    marginTop: theme.spacing.sm,
  },
});

export default RecordEventModal;

