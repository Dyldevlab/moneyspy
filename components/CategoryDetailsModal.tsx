import { IconSymbol } from '@/components/ui/icon-symbol';
import { useTheme } from '@/contexts/ThemeContext';
import { useTransactions } from '@/hooks/useTransactions';
import { Category, Transaction } from '@/lib/supabase';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { EditTransactionModal } from './EditTransactionModal';

interface CategoryDetailsModalProps {
  visible: boolean;
  onClose: () => void;
  category: Pick<Category, 'id' | 'title' | 'icon' | 'color' | 'budget'> | null;
  onEdit: () => void;
  onDelete: () => void;
  onTransactionChange?: () => void;
}

export function CategoryDetailsModal({
  visible,
  onClose,
  category,
  onEdit,
  onDelete,
  onTransactionChange,
}: CategoryDetailsModalProps) {
  const { theme } = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);

  const { transactions, loading, fetchTransactions } = useTransactions(category?.id);
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);
  const [isEditModalVisible, setIsEditModalVisible] = useState(false);

  useEffect(() => {
    if (visible && category?.id) {
      fetchTransactions();
    }
  }, [visible, category?.id, fetchTransactions]);

  if (!category) return null;

  const accentColor = category.color || theme.colors.primary;
  const totalSpent = transactions.reduce((sum, t) => sum + Math.abs(t.amount), 0);
  const budgetPercentage = category.budget > 0 ? (totalSpent / category.budget) * 100 : 0;
  const remaining = category.budget - totalSpent;
  const averagePerTransaction = transactions.length > 0 ? totalSpent / transactions.length : 0;

  const progressColor =
    budgetPercentage >= 90
      ? theme.colors.danger
      : budgetPercentage >= 70
      ? theme.colors.warning
      : theme.colors.success;

  const handleEditTransaction = (transaction: Transaction) => {
    setSelectedTransaction(transaction);
    setIsEditModalVisible(true);
  };

  const handleTransactionSuccess = () => {
    fetchTransactions();
    onTransactionChange?.();
  };

  const groupTransactionsByPeriod = () => {
    const today = new Date();
    const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const weekStart = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);

    const grouped = {
      today: [] as Transaction[],
      thisWeek: [] as Transaction[],
      thisMonth: [] as Transaction[],
      older: [] as Transaction[],
    };

    transactions.forEach((t) => {
      const d = new Date(t.transaction_date || t.created_at);
      if (d >= todayStart) grouped.today.push(t);
      else if (d >= weekStart) grouped.thisWeek.push(t);
      else if (d >= monthStart) grouped.thisMonth.push(t);
      else grouped.older.push(t);
    });

    return grouped;
  };

  const groupedTransactions = groupTransactionsByPeriod();

  const renderGroup = (title: string, list: Transaction[]) => {
    if (list.length === 0) return null;
    return (
      <View style={styles.periodGroup}>
        <Text style={styles.periodTitle}>{title}</Text>
        <View style={styles.transactionList}>
          {list.map((t, idx) => {
            const isPositive = t.amount >= 0;
            const description = t.description?.replace(' (Récurrent)', '') || 'Sans description';
            const isRecurrent = t.description?.includes('(Récurrent)');
            return (
              <TouchableOpacity
                key={t.id}
                style={[styles.transactionItem, idx === list.length - 1 && styles.transactionItemLast]}
                onPress={() => handleEditTransaction(t)}
                activeOpacity={0.7}
              >
                <View style={styles.transactionLeft}>
                  <View style={styles.descriptionRow}>
                    <Text style={styles.transactionDescription} numberOfLines={1}>
                      {description}
                    </Text>
                    {isRecurrent && (
                      <View style={styles.recurringBadge}>
                        <Text style={styles.recurringBadgeText}>auto</Text>
                      </View>
                    )}
                  </View>
                  <Text style={styles.transactionDate}>
                    {new Date(t.transaction_date || t.created_at).toLocaleDateString('fr-FR', {
                      weekday: 'short',
                      day: 'numeric',
                      month: 'short',
                    })}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.transactionAmount,
                    { color: isPositive ? theme.colors.success : theme.colors.danger },
                  ]}
                >
                  {isPositive ? '+' : '-'}
                  {Math.abs(t.amount).toFixed(2)}€
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    );
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.modal}>
          <View style={styles.modalHandle} />

          <View style={[styles.header, { backgroundColor: accentColor }]}>
            <View style={styles.headerTop}>
              <Text style={styles.categoryIcon}>{category.icon}</Text>
              <View style={styles.headerButtons}>
                <TouchableOpacity onPress={onEdit} style={styles.headerActionButton} activeOpacity={0.7}>
                  <IconSymbol name="pencil" size={16} color={theme.colors.textOnPrimary} />
                </TouchableOpacity>
                <TouchableOpacity onPress={onDelete} style={styles.headerActionButton} activeOpacity={0.7}>
                  <IconSymbol name="trash" size={16} color={theme.colors.textOnPrimary} />
                </TouchableOpacity>
              </View>
            </View>
            <Text style={styles.categoryTitle}>{category.title}</Text>

            <View style={styles.progressBarBackground}>
              <View
                style={[
                  styles.progressBarFill,
                  {
                    width: `${Math.min(budgetPercentage, 100)}%`,
                    backgroundColor: progressColor,
                  },
                ]}
              />
            </View>

            <View style={styles.budgetInfo}>
              <View style={styles.budgetItem}>
                <Text style={styles.budgetLabel}>Dépensé</Text>
                <Text style={styles.budgetValue}>{totalSpent.toFixed(0)}€</Text>
              </View>
              <View style={styles.budgetDivider} />
              <View style={styles.budgetItem}>
                <Text style={styles.budgetLabel}>Budget</Text>
                <Text style={styles.budgetValue}>{category.budget}€</Text>
              </View>
              <View style={styles.budgetDivider} />
              <View style={styles.budgetItem}>
                <Text style={styles.budgetLabel}>Restant</Text>
                <Text style={styles.budgetValue}>{remaining.toFixed(0)}€</Text>
              </View>
            </View>
          </View>

          <View style={styles.statsContainer}>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{transactions.length}</Text>
              <Text style={styles.statLabel}>Transactions</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{averagePerTransaction.toFixed(0)}€</Text>
              <Text style={styles.statLabel}>Moyenne</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={[styles.statValue, { color: accentColor }]}>
                {budgetPercentage.toFixed(0)}%
              </Text>
              <Text style={styles.statLabel}>Utilisé</Text>
            </View>
          </View>

          <ScrollView style={styles.content} contentContainerStyle={styles.contentInner} showsVerticalScrollIndicator={false}>
            {loading ? (
              <ActivityIndicator size="large" color={accentColor} style={styles.loader} />
            ) : transactions.length === 0 ? (
              <View style={styles.emptyState}>
                <View style={[styles.emptyIconCircle, { backgroundColor: theme.colors.primarySoft }]}>
                  <IconSymbol name="banknote" size={28} color={theme.colors.primary} />
                </View>
                <Text style={styles.emptyText}>Aucune transaction</Text>
                <Text style={styles.emptySubtext}>
                  Les transactions de cette catégorie apparaîtront ici
                </Text>
              </View>
            ) : (
              <>
                {renderGroup("Aujourd'hui", groupedTransactions.today)}
                {renderGroup('Cette semaine', groupedTransactions.thisWeek)}
                {renderGroup('Ce mois-ci', groupedTransactions.thisMonth)}
                {renderGroup('Plus ancien', groupedTransactions.older)}
              </>
            )}
          </ScrollView>

          <TouchableOpacity style={styles.closeButton} onPress={onClose} activeOpacity={0.7}>
            <Text style={styles.closeButtonText}>Fermer</Text>
          </TouchableOpacity>

          <EditTransactionModal
            visible={isEditModalVisible}
            onClose={() => {
              setIsEditModalVisible(false);
              setSelectedTransaction(null);
            }}
            transaction={selectedTransaction as any}
            onSuccess={handleTransactionSuccess}
          />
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
    modal: {
      backgroundColor: theme.mode === 'dark' ? '#0d2438' : '#ffffff',
      borderTopLeftRadius: radius.xxl,
      borderTopRightRadius: radius.xxl,
      maxHeight: '92%',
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
      zIndex: 10,
    },
    header: {
      paddingHorizontal: spacing.xxl,
      paddingTop: spacing.xl,
      paddingBottom: spacing.xxl,
      borderTopLeftRadius: radius.xxl,
      borderTopRightRadius: radius.xxl,
      marginTop: -spacing.lg,
    },
    headerTop: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: spacing.md,
    },
    categoryIcon: {
      fontSize: 48,
    },
    headerButtons: {
      flexDirection: 'row',
      gap: spacing.sm,
    },
    headerActionButton: {
      backgroundColor: 'rgba(255, 255, 255, 0.22)',
      width: 38,
      height: 38,
      borderRadius: radius.full,
      justifyContent: 'center',
      alignItems: 'center',
    },
    categoryTitle: {
      fontSize: 26,
      fontWeight: '800',
      color: colors.textOnPrimary,
      marginBottom: spacing.lg,
      letterSpacing: -0.3,
    },
    progressBarBackground: {
      width: '100%',
      height: 6,
      backgroundColor: 'rgba(255, 255, 255, 0.25)',
      borderRadius: radius.xs,
      overflow: 'hidden',
      marginBottom: spacing.lg,
    },
    progressBarFill: {
      height: '100%',
      borderRadius: radius.xs,
    },
    budgetInfo: {
      flexDirection: 'row',
      justifyContent: 'space-around',
      alignItems: 'center',
    },
    budgetItem: {
      alignItems: 'center',
      flex: 1,
    },
    budgetLabel: {
      fontSize: 11,
      color: 'rgba(255, 255, 255, 0.85)',
      fontWeight: '600',
      marginBottom: spacing.xs,
      letterSpacing: 0.3,
      textTransform: 'uppercase',
    },
    budgetValue: {
      fontSize: 17,
      color: colors.textOnPrimary,
      fontWeight: '700',
    },
    budgetDivider: {
      width: 1,
      height: 28,
      backgroundColor: 'rgba(255, 255, 255, 0.25)',
    },
    statsContainer: {
      flexDirection: 'row',
      paddingHorizontal: spacing.xl,
      paddingTop: spacing.lg,
      gap: spacing.md,
    },
    statCard: {
      flex: 1,
      backgroundColor: colors.surface,
      borderRadius: radius.md,
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.sm,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: colors.border,
    },
    statValue: {
      fontSize: 18,
      fontWeight: '700',
      color: colors.text,
      marginBottom: 2,
    },
    statLabel: {
      fontSize: 11,
      color: colors.textTertiary,
      fontWeight: '600',
      letterSpacing: 0.3,
    },
    content: {
      flex: 1,
    },
    contentInner: {
      paddingHorizontal: spacing.xl,
      paddingTop: spacing.lg,
      paddingBottom: spacing.md,
    },
    loader: {
      marginTop: spacing.xxxl,
    },
    emptyState: {
      alignItems: 'center',
      paddingVertical: spacing.xxxl,
    },
    emptyIconCircle: {
      width: 64,
      height: 64,
      borderRadius: radius.full,
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: spacing.lg,
    },
    emptyText: {
      fontSize: 16,
      fontWeight: '700',
      color: colors.text,
      marginBottom: spacing.xs,
    },
    emptySubtext: {
      fontSize: 13,
      color: colors.textTertiary,
      textAlign: 'center',
      paddingHorizontal: spacing.xxl,
    },
    periodGroup: {
      marginBottom: spacing.lg,
    },
    periodTitle: {
      fontSize: 11,
      fontWeight: '700',
      color: colors.textSecondary,
      marginBottom: spacing.sm,
      textTransform: 'uppercase',
      letterSpacing: 0.5,
    },
    transactionList: {
      backgroundColor: colors.surface,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.border,
      overflow: 'hidden',
    },
    transactionItem: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.lg,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.divider,
    },
    transactionItemLast: {
      borderBottomWidth: 0,
    },
    transactionLeft: {
      flex: 1,
      marginRight: spacing.md,
    },
    descriptionRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      marginBottom: 2,
    },
    transactionDescription: {
      fontSize: 14,
      fontWeight: '600',
      color: colors.text,
      flexShrink: 1,
    },
    recurringBadge: {
      backgroundColor: colors.primarySoft,
      borderRadius: radius.xs,
      paddingHorizontal: 6,
      paddingVertical: 1,
    },
    recurringBadgeText: {
      color: colors.primary,
      fontSize: 9,
      fontWeight: '700',
      textTransform: 'uppercase',
      letterSpacing: 0.4,
    },
    transactionDate: {
      fontSize: 11,
      color: colors.textTertiary,
      fontWeight: '500',
      textTransform: 'capitalize',
    },
    transactionAmount: {
      fontSize: 15,
      fontWeight: '700',
    },
    closeButton: {
      marginHorizontal: spacing.xl,
      marginTop: spacing.md,
      marginBottom: spacing.xxl,
      paddingVertical: spacing.md,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.sm,
      alignItems: 'center',
    },
    closeButtonText: {
      fontSize: 14,
      fontWeight: '600',
      color: colors.textSecondary,
    },
  });
}
