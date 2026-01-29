// components/AddCategoryModal.tsx
import { useCategories } from '@/hooks/useCategories';
import { Category } from '@/lib/supabase';
import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Modal,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';

interface AddCategoryModalProps {
  visible: boolean;
  onClose: () => void;
  categoryToEdit?: Category | null;
}

const ICONS = ['🍔', '🚗', '🏠', '💡', '🎮', '👕', '🎬', '✈️', '💰', '📱'];
const COLORS = ['#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#ec4899'];

export function AddCategoryModal({ visible, onClose, categoryToEdit }: AddCategoryModalProps) {
  const { addCategory, updateCategory, loading } = useCategories();

  const [title, setTitle] = useState('');
  const [selectedIcon, setSelectedIcon] = useState('🍔');
  const [selectedColor, setSelectedColor] = useState('#3b82f6');
  const [budget, setBudget] = useState('');
  const [type, setType] = useState<'expense' | 'income'>('expense');

  useEffect(() => {
    if (visible) {
      if (categoryToEdit) {
        // Mode édition
        setTitle(categoryToEdit.title || '');
        setSelectedIcon(categoryToEdit.icon || '🍔');
        setSelectedColor(categoryToEdit.color || '#3b82f6');
        setBudget(categoryToEdit.budget?.toString() || '0');
        setType(categoryToEdit.type || 'expense');
      } else {
        // Mode création - réinitialiser
        setTitle('');
        setSelectedIcon('🍔');
        setSelectedColor('#3b82f6');
        setBudget('');
        setType('expense');
      }
    }
  }, [visible, categoryToEdit]);

  const handleSubmit = async () => {
    if (!title.trim()) {
      Alert.alert('Erreur', 'Veuillez saisir un titre');
      return;
    }

    const budgetNumber = parseFloat(budget) || 0;

    if (budgetNumber <= 0) {
      Alert.alert('Erreur', 'Le budget doit être supérieur à 0');
      return;
    }

    const categoryData = {
      title: title.trim(),
      icon: selectedIcon,
      color: selectedColor,
      budget: budgetNumber,
      type,
    };

    try {
      if (categoryToEdit?.id) {
        // Mode édition
        await updateCategory(categoryToEdit.id, categoryData);
        Alert.alert('Succès', 'Catégorie modifiée avec succès');
      } else {
        // Mode création
        await addCategory(categoryData);
        Alert.alert('Succès', 'Catégorie créée avec succès');
      }

      onClose();
    } catch (error) {
      console.error('Erreur lors de la sauvegarde:', error);
      Alert.alert('Erreur', 'Impossible de sauvegarder la catégorie');
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <ScrollView 
          style={styles.scrollContainer}
          contentContainerStyle={styles.scrollContent}
          bounces={false}
        >
          <View style={styles.modalContainer}>
            <Text style={styles.title}>
              {categoryToEdit ? 'Modifier la catégorie' : 'Nouvelle catégorie'}
            </Text>

            {/* Type */}
            <View style={styles.section}>
              <Text style={styles.label}>Type</Text>
              <View style={styles.typeContainer}>
                <TouchableOpacity
                  style={[
                    styles.typeButton,
                    type === 'expense' && styles.typeButtonActive,
                  ]}
                  onPress={() => setType('expense')}
                  disabled={!!categoryToEdit} // 👈 Désactiver en mode édition
                >
                  <Text
                    style={[
                      styles.typeText,
                      type === 'expense' && styles.typeTextActive,
                    ]}
                  >
                    Dépense
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.typeButton,
                    type === 'income' && styles.typeButtonActive,
                  ]}
                  onPress={() => setType('income')}
                  disabled={!!categoryToEdit} // 👈 Désactiver en mode édition
                >
                  <Text
                    style={[
                      styles.typeText,
                      type === 'income' && styles.typeTextActive,
                    ]}
                  >
                    Revenu
                  </Text>
                </TouchableOpacity>
              </View>
              {categoryToEdit && (
                <Text style={styles.helperText}>
                  Le type ne peut pas être modifié
                </Text>
              )}
            </View>

            {/* Titre */}
            <View style={styles.section}>
              <Text style={styles.label}>Titre</Text>
              <TextInput
                style={styles.input}
                placeholder="Ex: Alimentation"
                value={title}
                onChangeText={setTitle}
                maxLength={50}
              />
            </View>

            {/* Budget */}
            <View style={styles.section}>
              <Text style={styles.label}>Budget mensuel (€)</Text>
              <TextInput
                style={styles.input}
                placeholder="Ex: 500"
                value={budget}
                onChangeText={setBudget}
                keyboardType="decimal-pad"
              />
            </View>

            {/* Icône */}
            <View style={styles.section}>
              <Text style={styles.label}>Icône</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.iconScroll}
              >
                {ICONS.map((icon) => (
                  <TouchableOpacity
                    key={icon}
                    style={[
                      styles.iconButton,
                      selectedIcon === icon && styles.iconButtonActive,
                    ]}
                    onPress={() => setSelectedIcon(icon)}
                  >
                    <Text style={styles.iconText}>{icon}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* Couleur */}
            <View style={styles.section}>
              <Text style={styles.label}>Couleur</Text>
              <View style={styles.colorContainer}>
                {COLORS.map((color) => (
                  <TouchableOpacity
                    key={color}
                    style={[
                      styles.colorButton,
                      { backgroundColor: color },
                      selectedColor === color && styles.colorButtonActive,
                    ]}
                    onPress={() => setSelectedColor(color)}
                  />
                ))}
              </View>
            </View>

            {/* Boutons */}
            <View style={styles.buttonContainer}>
              <TouchableOpacity
                style={[styles.button, styles.cancelButton]}
                onPress={onClose}
                disabled={loading}
              >
                <Text style={styles.cancelButtonText}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.button, styles.submitButton]}
                onPress={handleSubmit}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text style={styles.submitButtonText}>
                    {categoryToEdit ? 'Modifier' : 'Créer'}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  scrollContainer: {
    maxHeight: '90%',
  },
  scrollContent: {
    flexGrow: 1,
  },
  modalContainer: {
    backgroundColor: 'white',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingBottom: 40,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 20,
  },
  section: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  helperText: {
    fontSize: 12,
    color: '#9ca3af',
    marginTop: 4,
    fontStyle: 'italic',
  },
  input: {
    backgroundColor: '#f3f4f6',
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
    color: '#1f2937',
  },
  typeContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  typeButton: {
    flex: 1,
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
  },
  typeButtonActive: {
    backgroundColor: '#3b82f6',
  },
  typeText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6b7280',
  },
  typeTextActive: {
    color: 'white',
  },
  iconScroll: {
    flexDirection: 'row',
  },
  iconButton: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#f3f4f6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  iconButtonActive: {
    backgroundColor: '#dbeafe',
    borderWidth: 2,
    borderColor: '#3b82f6',
  },
  iconText: {
    fontSize: 32,
  },
  colorContainer: {
    flexDirection: 'row',
    gap: 12,
    flexWrap: 'wrap',
  },
  colorButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  colorButtonActive: {
    borderWidth: 3,
    borderColor: '#1f2937',
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  button: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#f3f4f6',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6b7280',
  },
  submitButton: {
    backgroundColor: '#3b82f6',
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
});
