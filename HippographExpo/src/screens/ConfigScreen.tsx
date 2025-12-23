import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  Modal,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import StorageService from '../services/StorageService';
import {EventType} from '../types';

const COLORS = [
  '#FF6B6B',
  '#4ECDC4',
  '#45B7D1',
  '#FFA07A',
  '#98D8C8',
  '#F7DC6F',
  '#BB8FCE',
  '#85C1E2',
  '#F8B88B',
  '#AED6F1',
];

const ConfigScreen = () => {
  const [eventTypes, setEventTypes] = useState<EventType[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingEventType, setEditingEventType] = useState<EventType | null>(
    null,
  );
  const [formName, setFormName] = useState('');
  const [formColor, setFormColor] = useState(COLORS[0]);

  useEffect(() => {
    loadEventTypes();
  }, []);

  const loadEventTypes = async () => {
    const types = await StorageService.getEventTypes();
    setEventTypes(types);
  };

  const handleAddPress = () => {
    setEditingEventType(null);
    setFormName('');
    setFormColor(COLORS[0]);
    setModalVisible(true);
  };

  const handleEditPress = (eventType: EventType) => {
    setEditingEventType(eventType);
    setFormName(eventType.name);
    setFormColor(eventType.color);
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!formName.trim()) {
      Alert.alert('Error', 'Please enter an event name');
      return;
    }

    try {
      if (editingEventType) {
        const updated: EventType = {
          ...editingEventType,
          name: formName.trim(),
          color: formColor,
        };
        await StorageService.updateEventType(updated);
        
        // Enable the event type when it's edited
        const enabled = await StorageService.getEnabledEventTypes();
        const currentEnabled = enabled !== null ? new Set(enabled) : new Set<string>();
        if (!currentEnabled.has(updated.id)) {
          currentEnabled.add(updated.id);
          await StorageService.saveEnabledEventTypes(Array.from(currentEnabled));
        }
      } else {
        const newEventType: EventType = {
          id: Date.now().toString(),
          name: formName.trim(),
          color: formColor,
        };
        await StorageService.addEventType(newEventType);
        
        // Enable new event types
        const enabled = await StorageService.getEnabledEventTypes();
        const currentEnabled = enabled !== null ? new Set(enabled) : new Set<string>();
        currentEnabled.add(newEventType.id);
        await StorageService.saveEnabledEventTypes(Array.from(currentEnabled));
      }
      await loadEventTypes();
      setModalVisible(false);
    } catch (error) {
      Alert.alert('Error', 'Failed to save event type');
    }
  };

  const handleDelete = async (id: string) => {
    Alert.alert(
      'Delete event type',
      'Are you sure you want to delete this event type? All associated events will be kept but may not display correctly.',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await StorageService.deleteEventType(id);
              await loadEventTypes();
            } catch (error) {
              Alert.alert('Error', 'Failed to delete event type');
            }
          },
        },
      ],
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}>
        <Text style={styles.title}>Configure events</Text>
        <Text style={styles.subtitle}>
          Add, edit, or remove event types
        </Text>

        <TouchableOpacity
          style={styles.addButton}
          onPress={handleAddPress}>
          <Text style={styles.addButtonText}>+ Add event type</Text>
        </TouchableOpacity>

        {eventTypes.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>
              No event types yet.{'\n'}
              Tap the button above to add your first event type.
            </Text>
          </View>
        ) : (
          <View style={styles.eventTypesList}>
            {eventTypes.map(eventType => (
              <View key={eventType.id} style={styles.eventTypeItem}>
                <View style={styles.eventTypeInfo}>
                  <View
                    style={[
                      styles.colorIndicator,
                      {backgroundColor: eventType.color},
                    ]}
                  />
                  <Text style={styles.eventTypeName}>{eventType.name}</Text>
                </View>
                <View style={styles.eventTypeActions}>
                  <TouchableOpacity
                    style={styles.editButton}
                    onPress={() => handleEditPress(eventType)}>
                    <Text style={styles.editButtonText}>Edit</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.deleteButton}
                    onPress={() => handleDelete(eventType.id)}>
                    <Text style={styles.deleteButtonText}>Delete</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        )}

        <Modal
          visible={modalVisible}
          animationType="slide"
          transparent={true}
          onRequestClose={() => setModalVisible(false)}>
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>
                {editingEventType ? 'Edit event type' : 'New event type'}
              </Text>

              <Text style={styles.inputLabel}>Name</Text>
              <TextInput
                style={styles.input}
                value={formName}
                onChangeText={setFormName}
                placeholder="Enter event name"
                placeholderTextColor="#999"
                returnKeyType="done"
              />

              <Text style={styles.inputLabel}>Color</Text>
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

              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={[styles.modalButton, styles.cancelButton]}
                  onPress={() => setModalVisible(false)}>
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalButton, styles.saveButton]}
                  onPress={handleSave}>
                  <Text style={styles.saveButtonText}>Save</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginBottom: 24,
  },
  addButton: {
    backgroundColor: '#4ECDC4',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  addButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  emptyState: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
    textAlign: 'center',
  },
  eventTypesList: {
    gap: 12,
  },
  eventTypeItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  eventTypeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  colorIndicator: {
    width: 24,
    height: 24,
    borderRadius: 12,
    marginRight: 12,
  },
  eventTypeName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
  },
  eventTypeActions: {
    flexDirection: 'row',
    gap: 8,
  },
  editButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: '#e3f2fd',
  },
  editButtonText: {
    color: '#1976d2',
    fontSize: 14,
    fontWeight: '500',
  },
  deleteButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: '#ffebee',
  },
  deleteButtonText: {
    color: '#d32f2f',
    fontSize: 14,
    fontWeight: '500',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    width: '90%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 24,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 24,
    color: '#333',
  },
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 24,
  },
  colorOption: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  colorOptionSelected: {
    borderColor: '#333',
    borderWidth: 3,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  modalButton: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
  },
  cancelButton: {
    backgroundColor: '#f5f5f5',
  },
  cancelButtonText: {
    color: '#666',
    fontSize: 16,
    fontWeight: '500',
  },
  saveButton: {
    backgroundColor: '#4ECDC4',
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default ConfigScreen;

