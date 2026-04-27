import { IconSymbol } from '@/components/ui/icon-symbol';
import { useTheme } from '@/contexts/ThemeContext';
import { useToast } from '@/contexts/ToastContext';
import { useFixedCharges } from '@/hooks/useFixedCharges';
import { useUserSettings } from '@/hooks/useUserSettings';
import { getErrorMessage } from '@/lib/errors';
import { haptic } from '@/lib/haptics';
import { FixedCharge } from '@/lib/supabase';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

const COMMON_ICONS = ['🏠', '⚡', '📶', '📱', '🎬', '🎵', '🚗', '🛡️', '💪', '📚', '☕', '💧'];

export default function BudgetSetupScreen() {
  const { theme } = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const toast = useToast();

  const { settings, updateSettings, loading: settingsLoading } = useUserSettings();
  const { fixedCharges, addCharge, updateCharge, deleteCharge } = useFixedCharges();

  const [paydayInput, setPaydayInput] = useState(settings?.payday?.toString() ?? '');
  const [savingsTargetInput, setSavingsTargetInput] = useState(
    settings?.monthly_savings_target?.toString() ?? ''
  );
  const [chargeModalVisible, setChargeModalVisible] = useState(false);
  const [editingCharge, setEditingCharge] = useState<FixedCharge | null>(null);

  // Resync inputs lorsque les settings arrivent du backend
  useEffect(() => {
    if (settings) {
      if (settings.payday !== null) setPaydayInput(settings.payday.toString());
      setSavingsTargetInput(settings.monthly_savings_target.toString());
    }
  }, [settings]);

  const totalFixed = fixedCharges
    .filter((c) => c.is_active)
    .reduce((sum, c) => sum + Number(c.amount), 0);

  const handleSaveSettings = async () => {
    const payday = parseInt(paydayInput, 10);
    if (isNaN(payday) || payday < 1 || payday > 31) {
      haptic.warning();
      toast.warning('Le jour de paie doit être entre 1 et 31');
      return;
    }
    const savingsTarget = parseFloat(savingsTargetInput || '0');
    if (isNaN(savingsTarget) || savingsTarget < 0) {
      haptic.warning();
      toast.warning('L’objectif d’épargne doit être un nombre positif');
      return;
    }

    try {
      await updateSettings({
        payday,
        monthly_savings_target: savingsTarget,
      });
      haptic.success();
      toast.success('Réglages enregistrés');
    } catch (err) {
      haptic.error();
      toast.error(getErrorMessage(err));
    }
  };

  const handleDeleteCharge = (charge: FixedCharge) => {
    haptic.warning();
    Alert.alert(
      'Supprimer la charge',
      `Supprimer "${charge.title}" ?`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteCharge(charge.id);
              haptic.success();
              toast.success('Charge supprimée');
            } catch (err) {
              haptic.error();
              toast.error(getErrorMessage(err));
            }
          },
        },
      ]
    );
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="Retour"
        >
          <IconSymbol name="chevron.left" size={20} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Budget quotidien</Text>
        <View style={styles.backButtonPlaceholder} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* ─── Bloc paie ─── */}
        <Animated.View entering={FadeInDown.duration(320).springify().damping(20)}>
          <Text style={styles.sectionTitle}>Jour de paie</Text>
          <Text style={styles.sectionHelp}>
            Le jour du mois où ton salaire tombe (ex : 28 si payé le 28 chaque mois).
          </Text>
          <View style={styles.inputCard}>
            <TextInput
              style={styles.input}
              value={paydayInput}
              onChangeText={setPaydayInput}
              keyboardType="number-pad"
              placeholder="ex : 28"
              placeholderTextColor={theme.colors.textMuted}
              maxLength={2}
            />
          </View>
        </Animated.View>

        {/* ─── Bloc objectif épargne ─── */}
        <Animated.View entering={FadeInDown.duration(320).delay(60).springify().damping(20)}>
          <Text style={styles.sectionTitle}>Objectif d&apos;épargne mensuel</Text>
          <Text style={styles.sectionHelp}>
            Montant que tu veux mettre de côté chaque mois. Soustrait du budget
            quotidien pour t&apos;assurer de tenir ton objectif.
          </Text>
          <View style={styles.inputCard}>
            <TextInput
              style={styles.input}
              value={savingsTargetInput}
              onChangeText={setSavingsTargetInput}
              keyboardType="decimal-pad"
              placeholder="0"
              placeholderTextColor={theme.colors.textMuted}
            />
            <Text style={styles.inputSuffix}>€</Text>
          </View>
        </Animated.View>

        <TouchableOpacity
          style={styles.saveButton}
          onPress={handleSaveSettings}
          activeOpacity={0.85}
        >
          <Text style={styles.saveButtonText}>Enregistrer</Text>
        </TouchableOpacity>

        {/* ─── Bloc charges fixes ─── */}
        <Animated.View
          entering={FadeInDown.duration(320).delay(140).springify().damping(20)}
          style={styles.chargesBlock}
        >
          <View style={styles.chargesHeader}>
            <View>
              <Text style={styles.sectionTitle}>Charges fixes</Text>
              <Text style={styles.sectionHelp}>
                Loyer, EDF, internet, abonnements… retirés du disponible avant calcul.
              </Text>
            </View>
            <Text style={styles.totalBadge}>
              {totalFixed.toLocaleString('fr-FR', { maximumFractionDigits: 0 })}€/mois
            </Text>
          </View>

          {fixedCharges.length === 0 ? (
            <View style={styles.emptyChargeCard}>
              <Text style={styles.emptyChargeText}>
                Aucune charge fixe. Ajoute ton loyer, ton internet, ton forfait…
              </Text>
            </View>
          ) : (
            <View style={styles.chargesList}>
              {fixedCharges.map((charge) => (
                <TouchableOpacity
                  key={charge.id}
                  onPress={() => {
                    setEditingCharge(charge);
                    setChargeModalVisible(true);
                  }}
                  onLongPress={() => handleDeleteCharge(charge)}
                  activeOpacity={0.7}
                  style={[
                    styles.chargeRow,
                    !charge.is_active && styles.chargeRowDisabled,
                  ]}
                >
                  <Text style={styles.chargeIcon}>{charge.icon}</Text>
                  <View style={styles.chargeText}>
                    <Text style={styles.chargeTitle}>{charge.title}</Text>
                    <Text style={styles.chargeSub}>
                      Le {charge.day_of_month} du mois
                      {!charge.is_active ? ' · inactive' : ''}
                    </Text>
                  </View>
                  <Text style={styles.chargeAmount}>
                    {Number(charge.amount).toLocaleString('fr-FR', { maximumFractionDigits: 0 })}€
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          <TouchableOpacity
            style={styles.addChargeButton}
            onPress={() => {
              setEditingCharge(null);
              setChargeModalVisible(true);
            }}
            activeOpacity={0.85}
          >
            <IconSymbol name="plus" size={14} color={theme.colors.primary} weight="bold" />
            <Text style={styles.addChargeText}>Ajouter une charge</Text>
          </TouchableOpacity>
        </Animated.View>
      </ScrollView>

      <FixedChargeModal
        visible={chargeModalVisible}
        onClose={() => {
          setChargeModalVisible(false);
          setEditingCharge(null);
        }}
        charge={editingCharge}
        onSave={async (data) => {
          try {
            if (editingCharge) {
              await updateCharge(editingCharge.id, data);
              toast.success('Charge mise à jour');
            } else {
              await addCharge(data);
              toast.success('Charge ajoutée');
            }
            haptic.success();
            setChargeModalVisible(false);
            setEditingCharge(null);
          } catch (err) {
            haptic.error();
            toast.error(getErrorMessage(err));
          }
        }}
      />

      {settingsLoading && (
        <View style={styles.loadingOverlay} pointerEvents="none">
          <Text style={styles.loadingText}>Chargement…</Text>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

// ─── Modal ajout/édition charge ───────────────────────────────────────────

function FixedChargeModal({
  visible,
  onClose,
  charge,
  onSave,
}: {
  visible: boolean;
  onClose: () => void;
  charge: FixedCharge | null;
  onSave: (data: {
    title: string;
    amount: number;
    day_of_month: number;
    icon: string;
    is_active: boolean;
  }) => Promise<void>;
}) {
  const { theme } = useTheme();
  const styles = useMemo(() => modalStyles(theme), [theme]);

  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [day, setDay] = useState('');
  const [icon, setIcon] = useState('🏠');
  const [saving, setSaving] = useState(false);

  // Re-init quand on ouvre la modale
  useEffect(() => {
    if (visible) {
      setTitle(charge?.title ?? '');
      setAmount(charge ? String(charge.amount) : '');
      setDay(charge ? String(charge.day_of_month) : '');
      setIcon(charge?.icon ?? '🏠');
    }
  }, [visible, charge]);

  const handleSave = async () => {
    if (saving) return;
    if (!title.trim()) return;
    const amountNum = parseFloat(amount);
    if (isNaN(amountNum) || amountNum <= 0) return;
    const dayNum = parseInt(day, 10);
    if (isNaN(dayNum) || dayNum < 1 || dayNum > 31) return;

    setSaving(true);
    try {
      await onSave({
        title: title.trim(),
        amount: amountNum,
        day_of_month: dayNum,
        icon,
        is_active: charge?.is_active ?? true,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.modalContainer}>
          <View style={styles.handle} />
          <Text style={styles.title}>{charge ? 'Modifier la charge' : 'Nouvelle charge'}</Text>

          <View style={styles.field}>
            <Text style={styles.label}>Nom</Text>
            <TextInput
              style={styles.input}
              value={title}
              onChangeText={setTitle}
              placeholder="ex : Loyer"
              placeholderTextColor={theme.colors.textMuted}
              maxLength={40}
            />
          </View>

          <View style={styles.row}>
            <View style={[styles.field, { flex: 2 }]}>
              <Text style={styles.label}>Montant</Text>
              <View style={styles.inputRow}>
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  value={amount}
                  onChangeText={setAmount}
                  keyboardType="decimal-pad"
                  placeholder="0"
                  placeholderTextColor={theme.colors.textMuted}
                />
                <Text style={styles.suffix}>€</Text>
              </View>
            </View>
            <View style={[styles.field, { flex: 1 }]}>
              <Text style={styles.label}>Jour</Text>
              <TextInput
                style={styles.input}
                value={day}
                onChangeText={setDay}
                keyboardType="number-pad"
                placeholder="1-31"
                placeholderTextColor={theme.colors.textMuted}
                maxLength={2}
              />
            </View>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Icône</Text>
            <View style={styles.iconRow}>
              {COMMON_ICONS.map((emoji) => (
                <TouchableOpacity
                  key={emoji}
                  onPress={() => setIcon(emoji)}
                  style={[
                    styles.iconChip,
                    icon === emoji && styles.iconChipSelected,
                  ]}
                >
                  <Text style={styles.iconEmoji}>{emoji}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.actions}>
            <TouchableOpacity
              style={[styles.button, styles.cancelButton]}
              onPress={onClose}
              activeOpacity={0.7}
            >
              <Text style={styles.cancelText}>Annuler</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.button, styles.submitButton, saving && { opacity: 0.5 }]}
              onPress={handleSave}
              disabled={saving}
              activeOpacity={0.85}
            >
              <Text style={styles.submitText}>{saving ? 'Enregistrement…' : 'Enregistrer'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────

function makeStyles(theme: ReturnType<typeof useTheme>['theme']) {
  const { colors, spacing, radius } = theme;
  return StyleSheet.create({
    container: {
      flex: 1,
    },
    header: {
      paddingTop: 60,
      paddingHorizontal: spacing.xl,
      paddingBottom: spacing.lg,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    backButton: {
      width: 36,
      height: 36,
      borderRadius: radius.full,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      justifyContent: 'center',
      alignItems: 'center',
    },
    backButtonPlaceholder: {
      width: 36,
    },
    headerTitle: {
      color: colors.text,
      fontSize: 17,
      fontWeight: '700',
    },
    content: {
      paddingHorizontal: spacing.xl,
      paddingBottom: 80,
    },
    sectionTitle: {
      color: colors.text,
      fontSize: 14,
      fontWeight: '700',
      textTransform: 'uppercase',
      letterSpacing: 0.5,
      marginBottom: 4,
    },
    sectionHelp: {
      color: colors.textTertiary,
      fontSize: 12,
      lineHeight: 17,
      marginBottom: spacing.md,
    },
    inputCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderRadius: radius.sm,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: spacing.md,
      marginBottom: spacing.lg,
    },
    input: {
      flex: 1,
      paddingVertical: 12,
      color: colors.text,
      fontSize: 16,
      fontWeight: '600',
    },
    inputSuffix: {
      color: colors.textTertiary,
      fontSize: 14,
      fontWeight: '600',
    },
    saveButton: {
      backgroundColor: colors.primary,
      borderRadius: radius.sm,
      paddingVertical: spacing.md,
      alignItems: 'center',
      marginBottom: spacing.xxl,
    },
    saveButtonText: {
      color: colors.textOnPrimary,
      fontSize: 14,
      fontWeight: '700',
    },
    chargesBlock: {
      marginTop: spacing.md,
    },
    chargesHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      marginBottom: spacing.md,
    },
    totalBadge: {
      color: colors.text,
      fontSize: 13,
      fontWeight: '700',
      backgroundColor: colors.surfaceSoft,
      borderRadius: radius.xs,
      paddingHorizontal: spacing.sm,
      paddingVertical: 4,
    },
    emptyChargeCard: {
      backgroundColor: colors.surfaceSoft,
      borderRadius: radius.sm,
      borderWidth: 1,
      borderColor: colors.borderSoft,
      padding: spacing.lg,
      marginBottom: spacing.md,
    },
    emptyChargeText: {
      color: colors.textSecondary,
      fontSize: 13,
      textAlign: 'center',
      lineHeight: 18,
    },
    chargesList: {
      backgroundColor: colors.surface,
      borderRadius: radius.sm,
      borderWidth: 1,
      borderColor: colors.border,
      overflow: 'hidden',
      marginBottom: spacing.md,
    },
    chargeRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.lg,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.divider,
    },
    chargeRowDisabled: {
      opacity: 0.5,
    },
    chargeIcon: {
      fontSize: 18,
    },
    chargeText: {
      flex: 1,
    },
    chargeTitle: {
      color: colors.text,
      fontSize: 14,
      fontWeight: '600',
    },
    chargeSub: {
      color: colors.textTertiary,
      fontSize: 11,
      marginTop: 2,
    },
    chargeAmount: {
      color: colors.text,
      fontSize: 15,
      fontWeight: '700',
    },
    addChargeButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.sm,
      backgroundColor: colors.primarySoft,
      borderRadius: radius.sm,
      paddingVertical: spacing.md,
    },
    addChargeText: {
      color: colors.primary,
      fontSize: 14,
      fontWeight: '700',
    },
    loadingOverlay: {
      ...StyleSheet.absoluteFillObject,
      justifyContent: 'center',
      alignItems: 'center',
    },
    loadingText: {
      color: colors.textTertiary,
      fontSize: 13,
    },
  });
}

function modalStyles(theme: ReturnType<typeof useTheme>['theme']) {
  const { colors, spacing, radius, shadows } = theme;
  return StyleSheet.create({
    overlay: {
      flex: 1,
      backgroundColor: colors.overlay,
      justifyContent: 'flex-end',
    },
    modalContainer: {
      backgroundColor: theme.mode === 'dark' ? '#0d2438' : '#ffffff',
      borderTopLeftRadius: radius.xl,
      borderTopRightRadius: radius.xl,
      paddingBottom: 30,
      paddingTop: spacing.md,
      paddingHorizontal: spacing.xl,
      ...shadows.large,
    },
    handle: {
      width: 40,
      height: 4,
      borderRadius: radius.full,
      backgroundColor: colors.borderStrong,
      alignSelf: 'center',
      marginBottom: spacing.md,
    },
    title: {
      color: colors.text,
      fontSize: 17,
      fontWeight: '700',
      marginBottom: spacing.lg,
    },
    field: {
      marginBottom: spacing.lg,
    },
    label: {
      color: colors.textSecondary,
      fontSize: 11,
      fontWeight: '700',
      textTransform: 'uppercase',
      letterSpacing: 0.5,
      marginBottom: spacing.sm,
    },
    input: {
      backgroundColor: colors.surface,
      borderRadius: radius.sm,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: spacing.md,
      paddingVertical: 12,
      color: colors.text,
      fontSize: 15,
    },
    inputRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
    },
    suffix: {
      color: colors.textTertiary,
      fontSize: 14,
      fontWeight: '600',
    },
    row: {
      flexDirection: 'row',
      gap: spacing.md,
    },
    iconRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: spacing.sm,
    },
    iconChip: {
      width: 40,
      height: 40,
      borderRadius: radius.full,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      justifyContent: 'center',
      alignItems: 'center',
    },
    iconChipSelected: {
      borderColor: colors.primary,
      backgroundColor: colors.primarySoft,
    },
    iconEmoji: {
      fontSize: 18,
    },
    actions: {
      flexDirection: 'row',
      gap: spacing.md,
      marginTop: spacing.md,
    },
    button: {
      flex: 1,
      borderRadius: radius.sm,
      paddingVertical: spacing.md,
      alignItems: 'center',
    },
    cancelButton: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    cancelText: {
      color: colors.textSecondary,
      fontSize: 14,
      fontWeight: '600',
    },
    submitButton: {
      backgroundColor: colors.primary,
    },
    submitText: {
      color: colors.textOnPrimary,
      fontSize: 14,
      fontWeight: '700',
    },
  });
}
