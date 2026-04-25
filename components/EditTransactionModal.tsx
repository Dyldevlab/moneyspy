import { IconSymbol } from '@/components/ui/icon-symbol';
import { useTheme } from '@/contexts/ThemeContext';
import { useToast } from '@/contexts/ToastContext';
import { haptic } from '@/lib/haptics';
import { supabase } from '@/lib/supabase';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

interface EditTransactionModalProps {
  visible: boolean;
  onClose: () => void;
  transaction: {
    id: string;
    description: string;
    amount: number;
    created_at: string;
    category_id: string;
  } | null;
  onSuccess?: () => void;
}

export function EditTransactionModal({
  visible,
  onClose,
  transaction,
  onSuccess,
}: EditTransactionModalProps) {
  const { theme } = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const toast = useToast();

  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (transaction) {
      setDescription(transaction.description || '');
      setAmount(Math.abs(transaction.amount).toString());
    }
  }, [transaction]);

  const handleSave = async () => {
    if (!transaction) return;

    if (!description.trim() || !amount) {
      haptic.warning();
      toast.warning('Veuillez remplir tous les champs');
      return;
    }

    const amountNumber = parseFloat(amount);
    if (isNaN(amountNumber) || amountNumber <= 0) {
      haptic.warning();
      toast.warning('Le montant doit être un nombre positif');
      return;
    }

    try {
      setLoading(true);
      const { error } = await supabase
        .from('transactions')
        .update({
          description: description.trim(),
          amount: transaction.amount < 0 ? -amountNumber : amountNumber,
        })
        .eq('id', transaction.id);

      if (error) throw error;
      haptic.success();
      toast.success('Transaction modifiée');
      onSuccess?.();
      onClose();
    } catch {
      haptic.error();
      toast.error('Impossible de modifier la transaction');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = () => {
    haptic.warning();
    Alert.alert(
      'Supprimer la transaction',
      'Êtes-vous sûr de vouloir supprimer cette transaction ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              const { error } = await supabase
                .from('transactions')
                .delete()
                .eq('id', transaction?.id);
              if (error) throw error;
              haptic.success();
              toast.success('Transaction supprimée');
              onSuccess?.();
              onClose();
            } catch {
              haptic.error();
              toast.error('Impossible de supprimer la transaction');
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  if (!transaction) return null;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.modalContainer}>
          <View style={styles.modalHandle} />

          <View style={styles.header}>
            <Text style={styles.title}>Modifier la transaction</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton} activeOpacity={0.7}>
              <IconSymbol name="xmark" size={16} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          <View style={styles.body}>
            <View style={styles.section}>
              <Text style={styles.label}>Description</Text>
              <TextInput
                style={styles.input}
                placeholder="Description"
                placeholderTextColor={theme.colors.textMuted}
                value={description}
                onChangeText={setDescription}
                maxLength={100}
              />
            </View>

            <View style={styles.section}>
              <Text style={styles.label}>Montant</Text>
              <View style={styles.amountInputRow}>
                <TextInput
                  style={styles.amountInput}
                  placeholder="0.00"
                  placeholderTextColor={theme.colors.textMuted}
                  value={amount}
                  onChangeText={setAmount}
                  keyboardType="decimal-pad"
                />
                <Text style={styles.currencyLabel}>€</Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.deleteButton}
              onPress={handleDelete}
              disabled={loading}
              activeOpacity={0.7}
            >
              <IconSymbol name="trash" size={16} color={theme.colors.danger} />
              <Text style={styles.deleteButtonText}>Supprimer la transaction</Text>
            </TouchableOpacity>

            <View style={styles.actionRow}>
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
                onPress={handleSave}
                disabled={loading}
                activeOpacity={0.85}
              >
                {loading ? (
                  <ActivityIndicator color={theme.colors.textOnPrimary} />
                ) : (
                  <Text style={styles.submitButtonText}>Enregistrer</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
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
    body: {
      padding: spacing.xl,
    },
    section: {
      marginBottom: spacing.lg,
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
    deleteButtonText: {
      fontSize: 14,
      fontWeight: '600',
      color: colors.danger,
    },
    actionRow: {
      flexDirection: 'row',
      gap: spacing.md,
    },
    button: {
      flex: 1,
      padding: spacing.md,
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
