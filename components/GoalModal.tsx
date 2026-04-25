import { DatePickerField } from '@/components/DatePickerField';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useTheme } from '@/contexts/ThemeContext';
import { useToast } from '@/contexts/ToastContext';
import { useSavingsGoals } from '@/hooks/useSavingsGoals';
import { haptic } from '@/lib/haptics';
import type { SavingsGoal } from '@/lib/supabase';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

const ICONS = ['🎯', '✈️', '🏠', '🚗', '💍', '🎁', '💻', '📱', '🐷', '🏖️', '🎓', '👶'];
const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16'];

type Props = {
  visible: boolean;
  onClose: () => void;
  goal?: SavingsGoal | null;
};

export function GoalModal({ visible, onClose, goal }: Props) {
  const { theme } = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const toast = useToast();
  const { addGoal, updateGoal, deleteGoal } = useSavingsGoals();

  const [title, setTitle] = useState('');
  const [icon, setIcon] = useState('🎯');
  const [color, setColor] = useState(theme.colors.primary);
  const [target, setTarget] = useState('');
  const [current, setCurrent] = useState('');
  const [hasDeadline, setHasDeadline] = useState(false);
  const [deadline, setDeadline] = useState<Date>(new Date(Date.now() + 90 * 24 * 60 * 60 * 1000));
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (visible) {
      if (goal) {
        setTitle(goal.title);
        setIcon(goal.icon);
        setColor(goal.color || theme.colors.primary);
        setTarget(goal.target_amount.toString());
        setCurrent(goal.current_amount.toString());
        setHasDeadline(!!goal.target_date);
        setDeadline(goal.target_date ? new Date(goal.target_date) : new Date(Date.now() + 90 * 24 * 60 * 60 * 1000));
      } else {
        setTitle('');
        setIcon('🎯');
        setColor(theme.colors.primary);
        setTarget('');
        setCurrent('');
        setHasDeadline(false);
      }
    }
  }, [visible, goal, theme.colors.primary]);

  const handleSubmit = async () => {
    const targetNum = parseFloat(target);
    const currentNum = parseFloat(current) || 0;

    if (!title.trim()) {
      haptic.warning();
      toast.warning('Donne un nom à ton objectif');
      return;
    }
    if (!targetNum || targetNum <= 0) {
      haptic.warning();
      toast.warning('Le montant cible doit être supérieur à 0');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        title: title.trim(),
        icon,
        color,
        target_amount: targetNum,
        current_amount: currentNum,
        target_date: hasDeadline ? deadline.toISOString().split('T')[0] : null,
      };

      if (goal) {
        await updateGoal(goal.id, payload);
        haptic.success();
        toast.success('Objectif modifié');
      } else {
        await addGoal(payload);
        haptic.success();
        toast.success('Objectif créé');
      }
      onClose();
    } catch {
      haptic.error();
      toast.error('Impossible de sauvegarder');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = () => {
    if (!goal) return;
    haptic.warning();
    Alert.alert('Supprimer l\'objectif', `Supprimer "${goal.title}" ?`, [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteGoal(goal.id);
            haptic.success();
            toast.success('Objectif supprimé');
            onClose();
          } catch {
            toast.error('Impossible de supprimer');
          }
        },
      },
    ]);
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.keyboardWrapper}
        >
          <View style={styles.modal}>
            <View style={styles.handle} />

            <View style={styles.header}>
              <Text style={styles.title}>{goal ? 'Modifier l\'objectif' : 'Nouvel objectif'}</Text>
              <TouchableOpacity onPress={onClose} style={styles.closeButton} activeOpacity={0.7}>
                <IconSymbol name="xmark" size={16} color={theme.colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
              <View style={styles.section}>
                <Text style={styles.label}>Nom</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Ex: Vacances été, Nouveau MacBook..."
                  placeholderTextColor={theme.colors.textMuted}
                  value={title}
                  onChangeText={setTitle}
                  maxLength={50}
                />
              </View>

              <View style={styles.section}>
                <Text style={styles.label}>Montant cible (€)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Ex: 1000"
                  placeholderTextColor={theme.colors.textMuted}
                  value={target}
                  onChangeText={setTarget}
                  keyboardType="decimal-pad"
                />
              </View>

              <View style={styles.section}>
                <Text style={styles.label}>Déjà épargné (€)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="0"
                  placeholderTextColor={theme.colors.textMuted}
                  value={current}
                  onChangeText={setCurrent}
                  keyboardType="decimal-pad"
                />
              </View>

              <View style={styles.section}>
                <View style={styles.deadlineHeader}>
                  <Text style={styles.label}>Échéance</Text>
                  <Switch
                    value={hasDeadline}
                    onValueChange={setHasDeadline}
                    trackColor={{ false: theme.colors.surfaceMedium, true: theme.colors.primary }}
                    thumbColor={theme.colors.textOnPrimary}
                  />
                </View>
                {hasDeadline && (
                  <DatePickerField
                    value={deadline}
                    onChange={setDeadline}
                    minimumDate={new Date()}
                  />
                )}
              </View>

              <View style={styles.section}>
                <Text style={styles.label}>Icône</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.iconScroll}>
                  {ICONS.map((emoji) => {
                    const active = icon === emoji;
                    return (
                      <TouchableOpacity
                        key={emoji}
                        style={[styles.iconButton, active && styles.iconButtonActive]}
                        onPress={() => setIcon(emoji)}
                        activeOpacity={0.8}
                      >
                        <Text style={styles.iconText}>{emoji}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>

              <View style={styles.section}>
                <Text style={styles.label}>Couleur</Text>
                <View style={styles.colorRow}>
                  {COLORS.map((c) => {
                    const active = color === c;
                    return (
                      <TouchableOpacity
                        key={c}
                        style={[
                          styles.colorButton,
                          { backgroundColor: c },
                          active && styles.colorButtonActive,
                        ]}
                        onPress={() => setColor(c)}
                        activeOpacity={0.8}
                      >
                        {active && (
                          <IconSymbol name="checkmark" size={16} color={theme.colors.textOnPrimary} weight="bold" />
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {goal && (
                <TouchableOpacity style={styles.deleteButton} onPress={handleDelete} activeOpacity={0.7}>
                  <IconSymbol name="trash" size={16} color={theme.colors.danger} />
                  <Text style={styles.deleteText}>Supprimer l'objectif</Text>
                </TouchableOpacity>
              )}

              <View style={styles.actions}>
                <TouchableOpacity style={styles.cancelButton} onPress={onClose} activeOpacity={0.7}>
                  <Text style={styles.cancelText}>Annuler</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.submitButton}
                  onPress={handleSubmit}
                  disabled={submitting}
                  activeOpacity={0.85}
                >
                  {submitting ? (
                    <ActivityIndicator color={theme.colors.textOnPrimary} />
                  ) : (
                    <Text style={styles.submitText}>{goal ? 'Modifier' : 'Créer'}</Text>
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
      maxHeight: '92%',
    },
    modal: {
      backgroundColor: theme.mode === 'dark' ? '#0d2438' : '#ffffff',
      borderTopLeftRadius: radius.xl,
      borderTopRightRadius: radius.xl,
      paddingBottom: 30,
      ...shadows.large,
    },
    handle: {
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
      color: colors.text,
      fontSize: 18,
      fontWeight: '700',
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
    content: {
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
    input: {
      backgroundColor: colors.surface,
      borderRadius: radius.sm,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.md,
      fontSize: 15,
      color: colors.text,
    },
    deadlineHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: spacing.sm,
    },
    iconScroll: {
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
    colorRow: {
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
      borderColor: theme.mode === 'dark' ? '#fff' : '#0f172a',
    },
    deleteButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.sm,
      backgroundColor: colors.dangerSoft,
      borderRadius: radius.sm,
      padding: spacing.md,
      marginBottom: spacing.lg,
    },
    deleteText: {
      color: colors.danger,
      fontSize: 14,
      fontWeight: '600',
    },
    actions: {
      flexDirection: 'row',
      gap: spacing.md,
    },
    cancelButton: {
      flex: 1,
      paddingVertical: spacing.md,
      borderRadius: radius.sm,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
    },
    cancelText: {
      color: colors.textSecondary,
      fontSize: 14,
      fontWeight: '600',
    },
    submitButton: {
      flex: 1,
      paddingVertical: spacing.md,
      borderRadius: radius.sm,
      backgroundColor: colors.primary,
      alignItems: 'center',
    },
    submitText: {
      color: colors.textOnPrimary,
      fontSize: 14,
      fontWeight: '700',
    },
  });
}
