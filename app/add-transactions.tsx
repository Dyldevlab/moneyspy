import { AmountInput } from '@/components/AmountInput';
import { CategorySelector } from '@/components/CategorySelector';
import { DatePickerField } from '@/components/DatePickerField';
import { FrequencySelector } from '@/components/FrequencySelector';
import { SuggestionsList } from '@/components/SuggestionsList';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useTheme } from '@/contexts/ThemeContext';
import { useToast } from '@/contexts/ToastContext';
import { useCategories } from '@/hooks/useCategories';
import { useCreateTransaction } from '@/hooks/useCreateTransaction';
import { useReceiptScanner } from '@/hooks/useReceiptScanner';
import { useTransactions } from '@/hooks/useTransactions';
import { suggestCategoryFor, useTransactionSuggestions } from '@/hooks/useTransactionSuggestions';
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

  const suggestions = useTransactionSuggestions(description, categories);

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
        await createTransaction({
          category,
          amount: parsedAmount,
          description,
          transactionDate,
          receiptUri,
        });
        haptic.success();
        toast.success('Transaction ajoutée');
      }
      router.back();
    } catch (error: any) {
      haptic.error();
      toast.error(error.message || 'Erreur inconnue');
    }
  };

  const incomeCategories = categories.filter(c => c.type === 'income');
  const expenseCategories = categories.filter(c => c.type === 'expense');

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.closeButton}
            activeOpacity={0.7}
          >
            <IconSymbol name="xmark" size={18} color={theme.colors.text} />
          </TouchableOpacity>
          <Text style={styles.title}>Nouvelle transaction</Text>
          <View style={styles.headerSpacer} />
        </View>

        <View style={styles.section}>
          <TouchableOpacity
            style={[styles.scanButton, scanning && styles.scanButtonDisabled]}
            onPress={handleScan}
            disabled={scanning}
            activeOpacity={0.85}
          >
            {receiptUri ? (
              <Image source={{ uri: receiptUri }} style={styles.scanThumbnail} />
            ) : (
              <View style={styles.scanIconBubble}>
                <IconSymbol
                  name={scanning ? 'arrow.clockwise' : 'doc.text'}
                  size={18}
                  color={theme.colors.primary}
                />
              </View>
            )}
            <View style={{ flex: 1 }}>
              <Text style={styles.scanTitle}>
                {scanning
                  ? 'Analyse en cours...'
                  : receiptUri
                  ? 'Ticket attaché'
                  : 'Scanner un ticket'}
              </Text>
              <Text style={styles.scanSubtitle}>
                {receiptUri
                  ? 'Tape pour changer la photo'
                  : "Photographie ton ticket et l'app remplit le formulaire"}
              </Text>
            </View>
            {receiptUri ? (
              <TouchableOpacity
                onPress={(e) => {
                  e.stopPropagation();
                  haptic.light();
                  setReceiptUri(null);
                }}
                hitSlop={8}
              >
                <IconSymbol name="xmark" size={14} color={theme.colors.textTertiary} />
              </TouchableOpacity>
            ) : (
              <IconSymbol name="chevron.right" size={14} color={theme.colors.textTertiary} />
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>Montant</Text>
          <AmountInput value={amount} onChangeText={setAmount} />
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>Description</Text>
          <TextInput
            style={styles.textInput}
            value={description}
            onChangeText={handleDescriptionChange}
            placeholder="Optionnel · Ex: Courses du mois"
            placeholderTextColor={theme.colors.textMuted}
          />
          <SuggestionsList suggestions={suggestions} onSelect={applySuggestion} />
        </View>

        {!isRecurring && (
          <View style={styles.section}>
            <Text style={styles.label}>Date</Text>
            <DatePickerField
              value={transactionDate}
              onChange={setTransactionDate}
              maximumDate={new Date()}
            />
            <View style={styles.dateButtons}>
              {QUICK_DATES.map(qd => (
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

        <View style={styles.section}>
          <View style={styles.recurringToggle}>
            <View style={styles.recurringInfo}>
              <View style={styles.recurringTitleRow}>
                <IconSymbol name="arrow.triangle.2.circlepath" size={16} color={theme.colors.primary} />
                <Text style={styles.recurringLabel}>Transaction récurrente</Text>
              </View>
              <Text style={styles.recurringDescription}>
                {isRecurring ? 'Sera créée automatiquement' : 'Activer pour répéter automatiquement'}
              </Text>
            </View>
            <Switch
              value={isRecurring}
              onValueChange={setIsRecurring}
              trackColor={{ false: theme.colors.surfaceMedium, true: theme.colors.primary }}
              thumbColor={theme.colors.textOnPrimary}
            />
          </View>
        </View>

        {isRecurring && (
          <View style={styles.section}>
            <Text style={styles.label}>Fréquence</Text>
            <FrequencySelector value={frequency} onChange={setFrequency} />
          </View>
        )}

        <CategorySelector
          title="Revenus"
          categories={incomeCategories}
          selectedId={selectedCategory}
          onSelect={setSelectedCategory}
        />

        <CategorySelector
          title="Dépenses"
          categories={expenseCategories}
          selectedId={selectedCategory}
          onSelect={setSelectedCategory}
        />

        <TouchableOpacity
          style={[
            styles.submitButton,
            (!amount || !selectedCategory || isCreating) && styles.submitButtonDisabled,
          ]}
          onPress={handleSubmit}
          disabled={!amount || !selectedCategory || isCreating}
          activeOpacity={0.85}
        >
          <Text style={styles.submitButtonText}>
            {isCreating
              ? 'Ajout en cours...'
              : isRecurring
              ? 'Créer la transaction récurrente'
              : 'Ajouter la transaction'}
          </Text>
        </TouchableOpacity>
      </ScrollView>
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
      paddingBottom: 60,
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: spacing.xl,
      paddingTop: 60,
      paddingBottom: spacing.lg,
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
      fontSize: 18,
      fontWeight: '700',
      color: colors.text,
    },
    headerSpacer: {
      width: 36,
    },
    section: {
      paddingHorizontal: spacing.xl,
      paddingVertical: spacing.lg,
    },
    scanButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      backgroundColor: colors.primarySoft,
      borderRadius: radius.md,
      padding: spacing.md,
      borderWidth: 1,
      borderColor: colors.primary,
    },
    scanButtonDisabled: {
      opacity: 0.6,
    },
    scanIconBubble: {
      width: 38,
      height: 38,
      borderRadius: radius.full,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      justifyContent: 'center',
      alignItems: 'center',
    },
    scanThumbnail: {
      width: 44,
      height: 44,
      borderRadius: radius.sm,
      borderWidth: 1,
      borderColor: colors.border,
    },
    scanTitle: {
      color: colors.text,
      fontSize: 14,
      fontWeight: '700',
      marginBottom: 2,
    },
    scanSubtitle: {
      color: colors.textSecondary,
      fontSize: 11,
    },
    label: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.textSecondary,
      marginBottom: spacing.sm,
      letterSpacing: 0.5,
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
      fontSize: 15,
      fontWeight: '600',
    },
    recurringDescription: {
      color: colors.textTertiary,
      fontSize: 12,
      lineHeight: 16,
    },
    submitButton: {
      backgroundColor: colors.primary,
      marginHorizontal: spacing.xl,
      marginTop: spacing.lg,
      padding: spacing.lg,
      borderRadius: radius.md,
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
      fontSize: 13,
      fontWeight: '500',
    },
  });
}
