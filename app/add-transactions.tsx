import { AmountInput } from '@/components/AmountInput';
import { CategorySelector } from '@/components/CategorySelector';
import { DatePickerField } from '@/components/DatePickerField';
import { FrequencySelector } from '@/components/FrequencySelector';
import { SuggestionsList } from '@/components/SuggestionsList';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useCelebration } from '@/contexts/CelebrationContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useToast } from '@/contexts/ToastContext';
import { useCategories } from '@/hooks/useCategories';
import { useCreateTransaction } from '@/hooks/useCreateTransaction';
import { useReceiptScanner } from '@/hooks/useReceiptScanner';
import { useTransactions } from '@/hooks/useTransactions';
import { suggestCategoryFor, useTransactionSuggestions } from '@/hooks/useTransactionSuggestions';
import { getErrorMessage } from '@/lib/errors';
import { haptic } from '@/lib/haptics';
import { RecurringFrequency } from '@/lib/supabase';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

const QUICK_DATES = [
  { label: "Aujourd'hui", offset: 0 },
  { label: 'Hier', offset: -1 },
  { label: '-7 jours', offset: -7 },
  { label: '-1 mois', offset: -30 },
];

export default function AddTransactionScreen() {
  const { theme } = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const toast = useToast();
  const { celebrate } = useCelebration();

  const { categories } = useCategories();
  const { transactions } = useTransactions();
  const { createTransaction, createRecurring, isCreating } = useCreateTransaction();
  const { scan, scanning } = useReceiptScanner();
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [transactionDate, setTransactionDate] = useState<Date>(new Date());
  const [isRecurring, setIsRecurring] = useState(false);
  const [frequency, setFrequency] = useState<RecurringFrequency>('monthly');
  const [receiptUri, setReceiptUri] = useState<string | null>(null);
  const [transactionType, setTransactionType] = useState<'expense' | 'income'>('expense');

  const suggestions = useTransactionSuggestions(description, categories);

  // Si l'utilisateur change le toggle dépense/revenu, on dé-sélectionne la
  // catégorie pour éviter d'envoyer une catégorie d'un autre type que celui choisi.
  const handleTypeChange = (next: 'expense' | 'income') => {
    if (next === transactionType) return;
    haptic.selection();
    setTransactionType(next);
    if (selectedCategory) {
      const cat = categories.find((c) => c.id === selectedCategory);
      if (cat && cat.type !== next) setSelectedCategory(null);
    }
  };

  const handleDescriptionChange = (value: string) => {
    setDescription(value);
    // Auto-catégorisation : si pas encore de catégorie sélectionnée et qu'on a un match
    if (!selectedCategory && value.length >= 3) {
      const suggested = suggestCategoryFor(value, transactions);
      if (suggested) setSelectedCategory(suggested);
    }
  };

  const applySuggestion = (s: typeof suggestions[number]) => {
    haptic.light();
    setDescription(s.description);
    setAmount(s.amount.toFixed(2));
    setSelectedCategory(s.categoryId);
  };

  const handleScan = () => {
    haptic.light();
    Alert.alert('Scanner un ticket', 'Choisis une source', [
      {
        text: 'Prendre une photo',
        onPress: async () => {
          const result = await scan('camera');
          if (result) applyScanResult(result);
        },
      },
      {
        text: 'Choisir dans la galerie',
        onPress: async () => {
          const result = await scan('library');
          if (result) applyScanResult(result);
        },
      },
      { text: 'Annuler', style: 'cancel' },
    ]);
  };

  const applyScanResult = (result: {
    data: { amount: number | null; date: Date | null; merchant: string | null };
    imageUri: string;
  }) => {
    const { data, imageUri } = result;
    if (data.amount !== null) setAmount(data.amount.toFixed(2));
    if (data.date !== null) setTransactionDate(data.date);
    if (data.merchant && !description) setDescription(data.merchant);
    setReceiptUri(imageUri);
  };

  const handleSubmit = async () => {
    const parsedAmount = parseFloat(amount);
    if (!amount || isNaN(parsedAmount) || parsedAmount <= 0) {
      haptic.warning();
      toast.warning('Veuillez entrer un montant valide');
      return;
    }

    if (!selectedCategory) {
      haptic.warning();
      toast.warning('Veuillez sélectionner une catégorie');
      return;
    }

    const category = categories.find(c => c.id === selectedCategory);
    if (!category) {
      haptic.error();
      toast.error('Catégorie introuvable');
      return;
    }

    try {
      if (isRecurring) {
        await createRecurring({ category, amount: parsedAmount, description, frequency });
        haptic.success();
        toast.success('Transaction récurrente créée');
      } else {
        const { receiptUploaded } = await createTransaction({
          category,
          amount: parsedAmount,
          description,
          transactionDate,
          receiptUri,
        });
        haptic.success();
        celebrate();
        if (receiptUploaded === false) {
          toast.warning('Transaction ajoutée, mais le ticket n’a pas pu être envoyé');
        } else {
          toast.success('Transaction ajoutée');
        }
      }
      router.back();
    } catch (error: unknown) {
      haptic.error();
      toast.error(getErrorMessage(error));
    }
  };

  const filteredCategories = categories.filter((c) => c.type === transactionType);
  const canSubmit = !!amount && !!selectedCategory && !isCreating;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.closeButton}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="Fermer"
        >
          <IconSymbol name="xmark" size={18} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Nouvelle transaction</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {/* ─── Toggle Dépense / Revenu ─── */}
        <View style={styles.section}>
          <View style={styles.typeToggle}>
            <TouchableOpacity
              style={[
                styles.typeOption,
                transactionType === 'expense' && {
                  backgroundColor: theme.colors.dangerSoft,
                  borderColor: theme.colors.danger,
                },
              ]}
              onPress={() => handleTypeChange('expense')}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel="Dépense"
            >
              <IconSymbol
                name="arrow.up"
                size={14}
                color={
                  transactionType === 'expense'
                    ? theme.colors.danger
                    : theme.colors.textTertiary
                }
                weight="bold"
              />
              <Text
                style={[
                  styles.typeText,
                  transactionType === 'expense' && { color: theme.colors.danger },
                ]}
              >
                Dépense
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.typeOption,
                transactionType === 'income' && {
                  backgroundColor: theme.colors.successSoft,
                  borderColor: theme.colors.success,
                },
              ]}
              onPress={() => handleTypeChange('income')}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel="Revenu"
            >
              <IconSymbol
                name="arrow.down"
                size={14}
                color={
                  transactionType === 'income'
                    ? theme.colors.success
                    : theme.colors.textTertiary
                }
                weight="bold"
              />
              <Text
                style={[
                  styles.typeText,
                  transactionType === 'income' && { color: theme.colors.success },
                ]}
              >
                Revenu
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ─── Bandeau scan ticket OCR ─── */}
        <View style={styles.section}>
          <TouchableOpacity
            style={[styles.scanBanner, scanning && { opacity: 0.6 }]}
            onPress={handleScan}
            disabled={scanning}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Scanner un ticket"
          >
            <View style={styles.scanIconWrap}>
              {receiptUri ? (
                <Image source={{ uri: receiptUri }} style={styles.scanThumbnail} />
              ) : (
                <IconSymbol
                  name={scanning ? 'arrow.clockwise' : 'doc.viewfinder'}
                  size={22}
                  color={theme.colors.primary}
                />
              )}
            </View>
            <View style={styles.scanTextBlock}>
              <Text style={styles.scanTitle}>
                {scanning
                  ? 'Analyse en cours…'
                  : receiptUri
                    ? 'Ticket attaché'
                    : 'Scanner un ticket'}
              </Text>
              <Text style={styles.scanSubtitle}>
                {receiptUri
                  ? 'Tape pour changer la photo'
                  : 'Photographie ton ticket, le montant et la date sont remplis auto'}
              </Text>
            </View>
            {receiptUri ? (
              <TouchableOpacity
                onPress={(e) => {
                  e.stopPropagation();
                  haptic.light();
                  setReceiptUri(null);
                }}
                hitSlop={10}
                style={styles.scanRemoveButton}
                accessibilityRole="button"
                accessibilityLabel="Retirer le ticket"
              >
                <IconSymbol name="xmark" size={14} color={theme.colors.textTertiary} />
              </TouchableOpacity>
            ) : (
              <IconSymbol name="chevron.right" size={14} color={theme.colors.textTertiary} />
            )}
          </TouchableOpacity>
        </View>

        {/* ─── Montant ─── */}
        <View style={styles.section}>
          <Text style={styles.label}>Montant</Text>
          <AmountInput value={amount} onChangeText={setAmount} />
        </View>

        {/* ─── Description ─── */}
        <View style={styles.section}>
          <Text style={styles.label}>Description</Text>
          <TextInput
            style={styles.textInput}
            value={description}
            onChangeText={handleDescriptionChange}
            placeholder="Optionnel · Ex : Courses du mois"
            placeholderTextColor={theme.colors.textMuted}
          />
          <SuggestionsList suggestions={suggestions} onSelect={applySuggestion} />
        </View>

        {/* ─── Catégorie filtrée par type ─── */}
        <CategorySelector
          title={transactionType === 'expense' ? 'Catégorie de dépense' : 'Catégorie de revenu'}
          categories={filteredCategories}
          selectedId={selectedCategory}
          onSelect={setSelectedCategory}
        />

        {/* ─── Date (si pas récurrent) ─── */}
        {!isRecurring && (
          <View style={styles.section}>
            <Text style={styles.label}>Date</Text>
            <DatePickerField
              value={transactionDate}
              onChange={setTransactionDate}
              maximumDate={new Date()}
            />
            <View style={styles.dateButtons}>
              {QUICK_DATES.map((qd) => (
                <TouchableOpacity
                  key={qd.label}
                  style={styles.dateButton}
                  onPress={() => {
                    haptic.selection();
                    const d = new Date();
                    d.setDate(d.getDate() + qd.offset);
                    setTransactionDate(d);
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={styles.dateButtonText}>{qd.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* ─── Toggle récurrent ─── */}
        <View style={styles.section}>
          <View style={styles.recurringToggle}>
            <View style={styles.recurringInfo}>
              <View style={styles.recurringTitleRow}>
                <IconSymbol
                  name="arrow.triangle.2.circlepath"
                  size={14}
                  color={theme.colors.primary}
                />
                <Text style={styles.recurringLabel}>Transaction récurrente</Text>
              </View>
              <Text style={styles.recurringDescription}>
                {isRecurring
                  ? 'Sera créée automatiquement'
                  : 'Active si elle se répète chaque mois'}
              </Text>
            </View>
            <Switch
              value={isRecurring}
              onValueChange={setIsRecurring}
              trackColor={{ false: theme.colors.surfaceMedium, true: theme.colors.primary }}
              thumbColor={theme.colors.textOnPrimary}
            />
          </View>

          {isRecurring && (
            <View style={{ marginTop: theme.spacing.md }}>
              <Text style={styles.label}>Fréquence</Text>
              <FrequencySelector value={frequency} onChange={setFrequency} />
            </View>
          )}
        </View>
      </ScrollView>

      {/* ─── Sticky submit footer ─── */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.submitButton, !canSubmit && styles.submitButtonDisabled]}
          onPress={handleSubmit}
          disabled={!canSubmit}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel="Ajouter la transaction"
        >
          <Text
            style={[
              styles.submitButtonText,
              !canSubmit && { color: theme.colors.textMuted },
            ]}
          >
            {isCreating
              ? 'Ajout en cours…'
              : isRecurring
                ? 'Créer la récurrente'
                : transactionType === 'income'
                  ? 'Ajouter le revenu'
                  : 'Ajouter la dépense'}
          </Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

function makeStyles(theme: ReturnType<typeof useTheme>['theme']) {
  const { colors, spacing, radius, shadows } = theme;
  return StyleSheet.create({
    container: {
      flex: 1,
    },
    scrollView: {
      flex: 1,
    },
    scrollContent: {
      paddingBottom: 120,
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: spacing.xl,
      paddingTop: 60,
      paddingBottom: spacing.md,
    },
    closeButton: {
      width: 36,
      height: 36,
      borderRadius: radius.full,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      justifyContent: 'center',
      alignItems: 'center',
    },
    title: {
      fontSize: 17,
      fontWeight: '700',
      color: colors.text,
    },
    headerSpacer: {
      width: 36,
    },
    section: {
      paddingHorizontal: spacing.xl,
      paddingVertical: spacing.md,
    },
    typeToggle: {
      flexDirection: 'row',
      gap: spacing.sm,
    },
    typeOption: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.sm,
      paddingVertical: 14,
      borderRadius: radius.sm,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    typeText: {
      color: colors.textTertiary,
      fontSize: 13,
      fontWeight: '700',
      letterSpacing: 0.3,
    },
    scanBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      backgroundColor: colors.surface,
      borderRadius: radius.md,
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.lg,
      borderWidth: 1,
      borderColor: colors.border,
    },
    scanIconWrap: {
      width: 44,
      height: 44,
      borderRadius: radius.sm,
      backgroundColor: colors.primarySoft,
      justifyContent: 'center',
      alignItems: 'center',
      overflow: 'hidden',
    },
    scanThumbnail: {
      width: 44,
      height: 44,
    },
    scanTextBlock: {
      flex: 1,
    },
    scanTitle: {
      color: colors.text,
      fontSize: 14,
      fontWeight: '700',
      marginBottom: 2,
    },
    scanSubtitle: {
      color: colors.textTertiary,
      fontSize: 11,
      lineHeight: 15,
    },
    scanRemoveButton: {
      width: 28,
      height: 28,
      borderRadius: radius.full,
      backgroundColor: colors.surfaceMedium,
      justifyContent: 'center',
      alignItems: 'center',
    },
    label: {
      fontSize: 11,
      fontWeight: '700',
      color: colors.textTertiary,
      marginBottom: spacing.sm,
      letterSpacing: 0.6,
      textTransform: 'uppercase',
    },
    textInput: {
      fontSize: 15,
      padding: spacing.md,
      backgroundColor: colors.surface,
      borderRadius: radius.sm,
      borderWidth: 1,
      borderColor: colors.border,
      color: colors.text,
    },
    recurringToggle: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderRadius: radius.md,
      padding: spacing.lg,
      borderWidth: 1,
      borderColor: colors.border,
    },
    recurringInfo: {
      flex: 1,
      marginRight: spacing.md,
    },
    recurringTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      marginBottom: spacing.xs,
    },
    recurringLabel: {
      color: colors.text,
      fontSize: 14,
      fontWeight: '600',
    },
    recurringDescription: {
      color: colors.textTertiary,
      fontSize: 11,
      lineHeight: 16,
    },
    footer: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
      paddingHorizontal: spacing.xl,
      paddingTop: spacing.md,
      paddingBottom: 24,
      backgroundColor: colors.surfaceMedium,
      borderTopWidth: 1,
      borderTopColor: colors.borderSoft,
    },
    submitButton: {
      backgroundColor: colors.primary,
      paddingVertical: 16,
      borderRadius: radius.sm,
      alignItems: 'center',
      ...shadows.button,
    },
    submitButtonDisabled: {
      backgroundColor: colors.surfaceStrong,
      shadowOpacity: 0,
      elevation: 0,
    },
    submitButtonText: {
      color: colors.textOnPrimary,
      fontSize: 15,
      fontWeight: '700',
      letterSpacing: 0.3,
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
      fontSize: 12,
      fontWeight: '500',
    },
  });
}
