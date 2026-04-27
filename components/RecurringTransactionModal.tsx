import { DatePickerField } from '@/components/DatePickerField';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useTheme } from '@/contexts/ThemeContext';
import { useToast } from '@/contexts/ToastContext';
import { useCategories } from '@/hooks/useCategories';
import { getErrorMessage } from '@/lib/errors';
import { haptic } from '@/lib/haptics';
import { RecurringFrequency, RecurringTransaction } from '@/lib/supabase';
import React, { useMemo, useState } from 'react';
import {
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

interface RecurringTransactionModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (transaction: Omit<RecurringTransaction, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => Promise<unknown>;
  transaction?: RecurringTransaction;
}

const FREQUENCIES: { key: RecurringFrequency; label: string }[] = [
  { key: 'daily', label: 'Quotidien' },
  { key: 'weekly', label: 'Hebdomadaire' },
  { key: 'monthly', label: 'Mensuel' },
  { key: 'yearly', label: 'Annuel' },
];

const QUICK_NEXT_DATES = [
  { label: "Aujourd'hui", offset: 0 },
  { label: 'Demain', offset: 1 },
  { label: '+7 jours', offset: 7 },
  { label: '+1 mois', offset: 30 },
];

export function RecurringTransactionModal({
  visible,
  onClose,
  onSave,
  transaction,
}: RecurringTransactionModalProps) {
  const { theme } = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const toast = useToast();

  const { categories } = useCategories();
  const [amount, setAmount] = useState(transaction?.amount.toString() || '');
  const [description, setDescription] = useState(transaction?.description || '');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(transaction?.category_id || null);
  const [frequency, setFrequency] = useState<RecurringFrequency>(transaction?.frequency || 'monthly');
  const [nextDate, setNextDate] = useState<Date>(
    transaction?.next_date ? new Date(transaction.next_date) : new Date()
  );
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    if (!amount || parseFloat(amount) <= 0) {
      haptic.warning();
      toast.warning('Veuillez entrer un montant valide');
      return;
    }
    if (!selectedCategory) {
      haptic.warning();
      toast.warning('Veuillez sélectionner une catégorie');
      return;
    }
    if (!description) {
      haptic.warning();
      toast.warning('Veuillez entrer une description');
      return;
    }

    setLoading(true);
    try {
      const category = categories.find(c => c.id === selectedCategory);
      if (!category) throw new Error('Catégorie introuvable');

      const finalAmount = category.type === 'expense'
        ? -Math.abs(parseFloat(amount))
        : Math.abs(parseFloat(amount));

      await onSave({
        category_id: selectedCategory,
        amount: finalAmount,
        description,
        frequency,
        start_date: new Date().toISOString(),
        next_date: nextDate.toISOString(),
        is_active: true,
      });

      haptic.success();
      toast.success('Transaction récurrente créée');
      onClose();
    } catch (error: unknown) {
      haptic.error();
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  const incomeCategories = categories.filter(c => c.type === 'income');
  const expenseCategories = categories.filter(c => c.type === 'expense');

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.keyboardWrapper}
        >
          <View style={styles.content}>
            <View style={styles.modalHandle} />

            <View style={styles.header}>
              <Text style={styles.title}>Transaction récurrente</Text>
              <TouchableOpacity onPress={onClose} style={styles.closeButton} activeOpacity={0.7}>
                <IconSymbol name="xmark" size={16} color={theme.colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
              <View style={styles.section}>
                <Text style={styles.label}>Montant</Text>
                <View style={styles.amountInputRow}>
                  <TextInput
                    style={styles.amountInput}
                    value={amount}
                    onChangeText={setAmount}
                    keyboardType="decimal-pad"
                    placeholder="0.00"
                    placeholderTextColor={theme.colors.textMuted}
                  />
                  <Text style={styles.currencyLabel}>€</Text>
                </View>
              </View>

              <View style={styles.section}>
                <Text style={styles.label}>Description</Text>
                <TextInput
                  style={styles.input}
                  value={description}
                  onChangeText={setDescription}
                  placeholder="Ex: Loyer, Salaire, Netflix..."
                  placeholderTextColor={theme.colors.textMuted}
                />
              </View>

              <View style={styles.section}>
                <Text style={styles.label}>Fréquence</Text>
                <View style={styles.frequencyGrid}>
                  {FREQUENCIES.map(freq => {
                    const isActive = frequency === freq.key;
                    return (
                      <TouchableOpacity
                        key={freq.key}
                        style={[styles.frequencyCard, isActive && styles.frequencyCardSelected]}
                        onPress={() => setFrequency(freq.key)}
                        activeOpacity={0.85}
                      >
                        <Text style={[styles.frequencyLabel, isActive && styles.frequencyLabelSelected]}>
                          {freq.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              <View style={styles.section}>
                <Text style={styles.label}>Prochaine occurrence</Text>
                <DatePickerField
                  value={nextDate}
                  onChange={setNextDate}
                  minimumDate={new Date()}
                />
                <View style={styles.dateButtons}>
                  {QUICK_NEXT_DATES.map(qd => (
                    <TouchableOpacity
                      key={qd.label}
                      style={styles.dateButton}
                      onPress={() => {
                        haptic.selection();
                        const d = new Date();
                        d.setDate(d.getDate() + qd.offset);
                        setNextDate(d);
                      }}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.dateButtonText}>{qd.label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {incomeCategories.length > 0 && (
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Revenus</Text>
                  <View style={styles.categoriesGrid}>
                    {incomeCategories.map(category => (
                      <TouchableOpacity
                        key={category.id}
                        style={[
                          styles.categoryCard,
                          selectedCategory === category.id && {
                            ...styles.categoryCardSelected,
                            borderColor: category.color || theme.colors.primary,
                          },
                        ]}
                        onPress={() => setSelectedCategory(category.id)}
                        activeOpacity={0.85}
                      >
                        <Text style={styles.categoryIcon}>{category.icon}</Text>
                        <Text style={styles.categoryName} numberOfLines={1}>{category.title}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              )}

              {expenseCategories.length > 0 && (
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Dépenses</Text>
                  <View style={styles.categoriesGrid}>
                    {expenseCategories.map(category => (
                      <TouchableOpacity
                        key={category.id}
                        style={[
                          styles.categoryCard,
                          selectedCategory === category.id && {
                            ...styles.categoryCardSelected,
                            borderColor: category.color || theme.colors.primary,
                          },
                        ]}
                        onPress={() => setSelectedCategory(category.id)}
                        activeOpacity={0.85}
                      >
                        <Text style={styles.categoryIcon}>{category.icon}</Text>
                        <Text style={styles.categoryName} numberOfLines={1}>{category.title}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              )}

              <TouchableOpacity
                style={[styles.saveButton, loading && styles.saveButtonDisabled]}
                onPress={handleSave}
                disabled={loading}
                activeOpacity={0.85}
              >
                <Text style={styles.saveButtonText}>
                  {loading ? 'Enregistrement...' : 'Enregistrer'}
                </Text>
              </TouchableOpacity>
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
    content: {
      backgroundColor: theme.mode === 'dark' ? '#0d2438' : '#ffffff',
      borderTopLeftRadius: radius.xl,
      borderTopRightRadius: radius.xl,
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
    scrollView: {
      flexGrow: 0,
    },
    scrollContent: {
      padding: spacing.xl,
      paddingBottom: spacing.xxxl,
    },
    section: {
      marginBottom: spacing.xl,
    },
    label: {
      color: colors.textSecondary,
      fontSize: 12,
      fontWeight: '700',
      marginBottom: spacing.sm,
      letterSpacing: 0.5,
      textTransform: 'uppercase',
    },
    sectionTitle: {
      color: colors.textSecondary,
      fontSize: 12,
      fontWeight: '700',
      marginBottom: spacing.md,
      letterSpacing: 0.5,
      textTransform: 'uppercase',
    },
    input: {
      backgroundColor: colors.surface,
      borderRadius: radius.sm,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.md,
      color: colors.text,
      fontSize: 15,
    },
    amountInputRow: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderRadius: radius.sm,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: spacing.md,
    },
    amountInput: {
      flex: 1,
      fontSize: 24,
      fontWeight: '700',
      color: colors.text,
      paddingVertical: spacing.md,
    },
    currencyLabel: {
      color: colors.textTertiary,
      fontSize: 18,
      fontWeight: '600',
    },
    frequencyGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: spacing.sm,
    },
    frequencyCard: {
      flex: 1,
      minWidth: '45%',
      backgroundColor: colors.surface,
      borderRadius: radius.sm,
      borderWidth: 1.5,
      borderColor: colors.border,
      paddingVertical: spacing.md,
      alignItems: 'center',
    },
    frequencyCardSelected: {
      backgroundColor: colors.primarySoft,
      borderColor: colors.primary,
    },
    frequencyLabel: {
      color: colors.textSecondary,
      fontSize: 13,
      fontWeight: '600',
    },
    frequencyLabelSelected: {
      color: colors.primary,
    },
    categoriesGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: spacing.sm,
    },
    categoryCard: {
      width: '31%',
      aspectRatio: 1,
      backgroundColor: colors.surface,
      borderRadius: radius.md,
      borderWidth: 1.5,
      borderColor: colors.border,
      justifyContent: 'center',
      alignItems: 'center',
      padding: spacing.sm,
    },
    categoryCardSelected: {
      backgroundColor: colors.primarySoft,
      borderWidth: 2,
    },
    categoryIcon: {
      fontSize: 26,
      marginBottom: 4,
    },
    categoryName: {
      color: colors.text,
      fontSize: 11,
      textAlign: 'center',
      fontWeight: '600',
    },
    saveButton: {
      backgroundColor: colors.primary,
      borderRadius: radius.sm,
      paddingVertical: spacing.lg,
      alignItems: 'center',
      marginTop: spacing.md,
      ...shadows.button,
    },
    saveButtonDisabled: {
      opacity: 0.6,
    },
    saveButtonText: {
      color: colors.textOnPrimary,
      fontSize: 15,
      fontWeight: '700',
    },
    dateDisplay: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      backgroundColor: colors.primarySoft,
      borderRadius: radius.sm,
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.lg,
      marginBottom: spacing.md,
    },
    dateText: {
      color: colors.primary,
      fontSize: 14,
      fontWeight: '600',
    },
    dateButtons: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: spacing.sm,
      marginTop: spacing.md,
    },
    dateButton: {
      flex: 1,
      minWidth: '45%',
      backgroundColor: colors.surface,
      borderRadius: radius.xs,
      borderWidth: 1,
      borderColor: colors.border,
      paddingVertical: spacing.sm,
      alignItems: 'center',
    },
    dateButtonText: {
      color: colors.textSecondary,
      fontSize: 13,
      fontWeight: '500',
    },
  });
}
