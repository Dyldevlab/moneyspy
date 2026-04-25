import { IconSymbol } from '@/components/ui/icon-symbol';
import { useTheme } from '@/contexts/ThemeContext';
import { useToast } from '@/contexts/ToastContext';
import { useCategories } from '@/hooks/useCategories';
import { haptic } from '@/lib/haptics';
import { Category } from '@/lib/supabase';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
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

const ICONS = ['🍔', '🚗', '🏠', '💡', '🎮', '👕', '🎬', '✈️', '💰', '📱', '🏥', '📚', '🎁', '☕', '🛒'];
const COLORS = ['#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16'];

export function AddCategoryModal({ visible, onClose, categoryToEdit }: AddCategoryModalProps) {
  const { theme } = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const toast = useToast();

  const { addCategory, updateCategory, loading } = useCategories();

  const [title, setTitle] = useState('');
  const [selectedIcon, setSelectedIcon] = useState('🍔');
  const [selectedColor, setSelectedColor] = useState(theme.colors.primary);
  const [budget, setBudget] = useState('');
  const [type, setType] = useState<'expense' | 'income'>('expense');

  useEffect(() => {
    if (visible) {
      if (categoryToEdit) {
        setTitle(categoryToEdit.title || '');
        setSelectedIcon(categoryToEdit.icon || '🍔');
        setSelectedColor(categoryToEdit.color || theme.colors.primary);
        setBudget(categoryToEdit.budget?.toString() || '0');
        setType(categoryToEdit.type || 'expense');
      } else {
        setTitle('');
        setSelectedIcon('🍔');
        setSelectedColor(theme.colors.primary);
        setBudget('');
        setType('expense');
      }
    }
  }, [visible, categoryToEdit, theme.colors.primary]);

  const handleSubmit = async () => {
    if (!title.trim()) {
      haptic.warning();
      toast.warning('Veuillez saisir un titre');
      return;
    }

    const budgetNumber = parseFloat(budget) || 0;
    if (budgetNumber <= 0) {
      haptic.warning();
      toast.warning('Le budget doit être supérieur à 0');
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
        await updateCategory(categoryToEdit.id, categoryData);
        haptic.success();
        toast.success('Catégorie modifiée');
      } else {
        await addCategory(categoryData);
        haptic.success();
        toast.success('Catégorie créée');
      }
      onClose();
    } catch {
      haptic.error();
      toast.error('Impossible de sauvegarder la catégorie');
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.keyboardWrapper}
        >
          <View style={styles.modalContainer}>
            <View style={styles.modalHandle} />

            <View style={styles.header}>
              <Text style={styles.title}>
                {categoryToEdit ? 'Modifier la catégorie' : 'Nouvelle catégorie'}
              </Text>
              <TouchableOpacity onPress={onClose} style={styles.closeButton} activeOpacity={0.7}>
                <IconSymbol name="xmark" size={16} color={theme.colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
              <View style={styles.section}>
                <Text style={styles.label}>Type</Text>
                <View style={styles.typeContainer}>
                  <TouchableOpacity
                    style={[styles.typeButton, type === 'expense' && styles.typeButtonActive]}
                    onPress={() => setType('expense')}
                    disabled={!!categoryToEdit}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.typeText, type === 'expense' && styles.typeTextActive]}>
                      Dépense
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.typeButton, type === 'income' && styles.typeButtonActive]}
                    onPress={() => setType('income')}
                    disabled={!!categoryToEdit}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.typeText, type === 'income' && styles.typeTextActive]}>
                      Revenu
                    </Text>
                  </TouchableOpacity>
                </View>
                {categoryToEdit && (
                  <Text style={styles.helperText}>Le type ne peut pas être modifié</Text>
                )}
              </View>

              <View style={styles.section}>
                <Text style={styles.label}>Titre</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Ex: Alimentation"
                  placeholderTextColor={theme.colors.textMuted}
                  value={title}
                  onChangeText={setTitle}
                  maxLength={50}
                />
              </View>

              <View style={styles.section}>
                <Text style={styles.label}>Budget mensuel (€)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Ex: 500"
                  placeholderTextColor={theme.colors.textMuted}
                  value={budget}
                  onChangeText={setBudget}
                  keyboardType="decimal-pad"
                />
              </View>

              <View style={styles.section}>
                <Text style={styles.label}>Icône</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.iconScrollContent}>
                  {ICONS.map(icon => (
                    <TouchableOpacity
                      key={icon}
                      style={[styles.iconButton, selectedIcon === icon && styles.iconButtonActive]}
                      onPress={() => setSelectedIcon(icon)}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.iconText}>{icon}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>

              <View style={styles.section}>
                <Text style={styles.label}>Couleur</Text>
                <View style={styles.colorContainer}>
                  {COLORS.map(color => {
                    const isActive = selectedColor === color;
                    return (
                      <TouchableOpacity
                        key={color}
                        style={[styles.colorButton, { backgroundColor: color }, isActive && styles.colorButtonActive]}
                        onPress={() => setSelectedColor(color)}
                        activeOpacity={0.8}
                      >
                        {isActive && (
                          <IconSymbol name="checkmark" size={16} color={theme.colors.textOnPrimary} weight="bold" />
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              <View style={styles.buttonContainer}>
                <TouchableOpacity
                  style={[styles.button, styles.cancelButton]}
                  onPress={onClose}
                  disabled={loading}
                  activeOpacity={0.7}
                >
                  <Text style={styles.cancelButtonText}>Annuler</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.button, styles.submitButton]}
                  onPress={handleSubmit}
                  disabled={loading}
                  activeOpacity={0.85}
                >
                  {loading ? (
                    <ActivityIndicator color={theme.colors.textOnPrimary} />
                  ) : (
                    <Text style={styles.submitButtonText}>
                      {categoryToEdit ? 'Modifier' : 'Créer'}
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

function makeStyles(theme: ReturnType<typeof useTheme>['theme']) {
  const { colors, spacing, radius, shadows } = theme;
  return StyleSheet.create({
    overlay: {
      flex: 1,
      backgroundColor: colors.overlay,
      justifyContent: 'flex-end',
    },
    keyboardWrapper: {
      maxHeight: '90%',
    },
    modalContainer: {
      backgroundColor: theme.mode === 'dark' ? '#0d2438' : '#ffffff',
      borderTopLeftRadius: radius.xl,
      borderTopRightRadius: radius.xl,
      paddingBottom: 30,
      ...shadows.large,
    },
    modalHandle: {
      width: 40,
      height: 4,
      borderRadius: radius.full,
      backgroundColor: colors.borderStrong,
      alignSelf: 'center',
      marginTop: spacing.md,
      marginBottom: spacing.sm,
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: spacing.xl,
      paddingVertical: spacing.lg,
      borderBottomWidth: 1,
      borderBottomColor: colors.divider,
    },
    title: {
      fontSize: 18,
      fontWeight: '700',
      color: colors.text,
    },
    closeButton: {
      width: 32,
      height: 32,
      borderRadius: radius.full,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      justifyContent: 'center',
      alignItems: 'center',
    },
    scrollContent: {
      padding: spacing.xl,
    },
    section: {
      marginBottom: spacing.xl,
    },
    label: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.textSecondary,
      marginBottom: spacing.sm,
      letterSpacing: 0.5,
      textTransform: 'uppercase',
    },
    helperText: {
      fontSize: 11,
      color: colors.textTertiary,
      marginTop: spacing.xs,
      fontStyle: 'italic',
    },
    input: {
      backgroundColor: colors.surface,
      borderRadius: radius.sm,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.md,
      fontSize: 15,
      color: colors.text,
    },
    typeContainer: {
      flexDirection: 'row',
      gap: spacing.md,
    },
    typeButton: {
      flex: 1,
      paddingVertical: spacing.md,
      borderRadius: radius.sm,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
    },
    typeButtonActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    typeText: {
      fontSize: 14,
      fontWeight: '600',
      color: colors.textSecondary,
    },
    typeTextActive: {
      color: colors.textOnPrimary,
    },
    iconScrollContent: {
      gap: spacing.md,
      paddingVertical: spacing.xs,
    },
    iconButton: {
      width: 56,
      height: 56,
      borderRadius: radius.full,
      backgroundColor: colors.surface,
      borderWidth: 1.5,
      borderColor: colors.border,
      justifyContent: 'center',
      alignItems: 'center',
    },
    iconButtonActive: {
      backgroundColor: colors.primarySoft,
      borderColor: colors.primary,
      borderWidth: 2,
    },
    iconText: {
      fontSize: 28,
    },
    colorContainer: {
      flexDirection: 'row',
      gap: spacing.md,
      flexWrap: 'wrap',
    },
    colorButton: {
      width: 44,
      height: 44,
      borderRadius: radius.full,
      justifyContent: 'center',
      alignItems: 'center',
    },
    colorButtonActive: {
      borderWidth: 3,
      borderColor: theme.mode === 'dark' ? '#ffffff' : '#0f172a',
    },
    buttonContainer: {
      flexDirection: 'row',
      gap: spacing.md,
      marginTop: spacing.md,
    },
    button: {
      flex: 1,
      paddingVertical: spacing.md,
      borderRadius: radius.sm,
      alignItems: 'center',
      justifyContent: 'center',
    },
    cancelButton: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    cancelButtonText: {
      fontSize: 14,
      fontWeight: '600',
      color: colors.textSecondary,
    },
    submitButton: {
      backgroundColor: colors.primary,
    },
    submitButtonText: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.textOnPrimary,
    },
  });
}
