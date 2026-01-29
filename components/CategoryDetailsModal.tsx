// components/CategoryDetailsModal.tsx
import { useTransactions } from '@/hooks/useTransactions';
import { Category, Transaction } from '@/lib/supabase';
import { useEffect, useState } from 'react';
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
  const { transactions, loading, fetchTransactions } = useTransactions(category?.id);
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);
  const [isEditModalVisible, setIsEditModalVisible] = useState(false);

  // Recharger les transactions quand le modal s'ouvre
  useEffect(() => {
    if (visible && category?.id) {
      fetchTransactions();
    }
  }, [visible, category?.id, fetchTransactions]);

  const handleEditTransaction = (transaction: Transaction) => {
    setSelectedTransaction(transaction);
    setIsEditModalVisible(true);
  };

  const handleTransactionSuccess = () => {
    fetchTransactions(); // Recharger les transactions
    onTransactionChange?.(); // Recharger les catégories pour mettre à jour le "spent"
  };

  if (!category) {
    return null;
  }

  // Calculs et statistiques
  const totalSpent = transactions.reduce((sum, t) => sum + Math.abs(t.amount), 0);
  const budgetPercentage = (totalSpent / category.budget) * 100;
  const remaining = category.budget - totalSpent;
  const averagePerTransaction = transactions.length > 0 ? totalSpent / transactions.length : 0;

  // Grouper les transactions par période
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

    transactions.forEach((transaction) => {
      const transactionDate = new Date(transaction.transaction_date || transaction.created_at);

      if (transactionDate >= todayStart) {
        grouped.today.push(transaction);
      } else if (transactionDate >= weekStart) {
        grouped.thisWeek.push(transaction);
      } else if (transactionDate >= monthStart) {
        grouped.thisMonth.push(transaction);
      } else {
        grouped.older.push(transaction);
      }
    });

    return grouped;
  };

  const groupedTransactions = groupTransactionsByPeriod();

  const renderTransactionGroup = (title: string, transactionsList: Transaction[]) => {
    if (transactionsList.length === 0) return null;

    return (
      <View style={styles.periodGroup}>
        <Text style={styles.periodTitle}>{title}</Text>
        {transactionsList.map((transaction) => (
          <TouchableOpacity
            key={transaction.id}
            style={styles.transactionItem}
            onPress={() => handleEditTransaction(transaction)}
            activeOpacity={0.7}
          >
            <View style={styles.transactionLeft}>
              <View style={styles.descriptionRow}>
                <Text style={styles.transactionDescription}>
                  {transaction.description?.replace(' (Récurrent)', '') || 'Sans description'}
                </Text>
                {transaction.description?.includes('(Récurrent)') && (
                  <View style={styles.recurringBadge}>
                    <Text style={styles.recurringBadgeText}>🔄</Text>
                  </View>
                )}
              </View>
              <Text style={styles.transactionDate}>
                {new Date(transaction.transaction_date || transaction.created_at).toLocaleDateString('fr-FR', {
                  weekday: 'short',
                  day: 'numeric',
                  month: 'short',
                })}
              </Text>
            </View>
            <Text
              style={[
                styles.transactionAmount,
                { color: transaction.amount < 0 ? '#ef4444' : '#10b981' },
              ]}
            >
              {transaction.amount < 0 ? '-' : '+'}
              {Math.abs(transaction.amount).toFixed(2)}€
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.modal}>
          {/* Header */}
          <View style={[styles.header, { backgroundColor: category.color || '#3b82f6' }]}>
            <View style={styles.headerTop}>
              <Text style={styles.categoryIcon}>{category.icon}</Text>
              <View style={styles.headerButtons}>
                <TouchableOpacity onPress={onEdit} style={styles.actionButton}>
                  <Text style={styles.actionButtonText}>✏️</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={onDelete} style={styles.actionButton}>
                  <Text style={styles.actionButtonText}>🗑️</Text>
                </TouchableOpacity>
              </View>
            </View>
            <Text style={styles.categoryTitle}>{category.title}</Text>

            {/* Barre de progression */}
            <View style={styles.progressBarBackground}>
              <View
                style={[
                  styles.progressBarFill,
                  {
                    width: `${Math.min(budgetPercentage, 100)}%`,
                    backgroundColor: budgetPercentage >= 90 ? '#ef4444' : budgetPercentage >= 70 ? '#f59e0b' : '#10b981',
                  },
                ]}
              />
            </View>

            <View style={styles.budgetInfo}>
              <View>
                <Text style={styles.budgetLabel}>Dépensé</Text>
                <Text style={styles.budgetValue}>{totalSpent.toFixed(2)}€</Text>
              </View>
              <View style={styles.budgetDivider} />
              <View>
                <Text style={styles.budgetLabel}>Budget</Text>
                <Text style={styles.budgetValue}>{category.budget}€</Text>
              </View>
              <View style={styles.budgetDivider} />
              <View>
                <Text style={styles.budgetLabel}>Restant</Text>
                <Text style={[styles.budgetValue, { color: remaining >= 0 ? '#10b981' : '#ef4444' }]}>
                  {remaining.toFixed(2)}€
                </Text>
              </View>
            </View>
          </View>

          {/* Statistiques */}
          <View style={styles.statsContainer}>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{transactions.length}</Text>
              <Text style={styles.statLabel}>Transactions</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{averagePerTransaction.toFixed(2)}€</Text>
              <Text style={styles.statLabel}>Moyenne</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={[styles.statValue, { color: category.color || '#3b82f6' }]}>
                {budgetPercentage.toFixed(0)}%
              </Text>
              <Text style={styles.statLabel}>Utilisé</Text>
            </View>
          </View>

          {/* Transactions groupées par période */}
          <ScrollView style={styles.content}>
            {loading ? (
              <ActivityIndicator size="large" color={category.color || '#3b82f6'} style={styles.loader} />
            ) : transactions.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyIcon}>📭</Text>
                <Text style={styles.emptyText}>Aucune transaction</Text>
                <Text style={styles.emptySubtext}>
                  Les transactions de cette catégorie apparaîtront ici
                </Text>
              </View>
            ) : (
              <>
                {renderTransactionGroup("Aujourd'hui", groupedTransactions.today)}
                {renderTransactionGroup("Cette semaine", groupedTransactions.thisWeek)}
                {renderTransactionGroup("Ce mois-ci", groupedTransactions.thisMonth)}
                {renderTransactionGroup("Plus ancien", groupedTransactions.older)}
              </>
            )}
          </ScrollView>

          {/* Bouton Fermer */}
          <TouchableOpacity style={styles.closeButton} onPress={onClose}>
            <Text style={styles.closeButtonText}>Fermer</Text>
          </TouchableOpacity>

          {/* Modal d'édition */}
          <EditTransactionModal
            visible={isEditModalVisible}
            onClose={() => {
              setIsEditModalVisible(false);
              setSelectedTransaction(null);
            }}
            transaction={selectedTransaction}
            onSuccess={handleTransactionSuccess}
          />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'flex-end',
  },
  modal: {
    backgroundColor: '#f8fafc',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: '92%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 10,
  },
  header: {
    padding: 24,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  categoryIcon: {
    fontSize: 56,
  },
  headerButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  actionButtonText: {
    fontSize: 20,
  },
  categoryTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 16,
  },
  progressBarBackground: {
    width: '100%',
    height: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 16,
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  budgetInfo: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  budgetLabel: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.8)',
    fontWeight: '500',
    marginBottom: 4,
    textAlign: 'center',
  },
  budgetValue: {
    fontSize: 18,
    color: 'white',
    fontWeight: 'bold',
    textAlign: 'center',
  },
  budgetDivider: {
    width: 1,
    height: 32,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
  statsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 16,
    gap: 12,
    backgroundColor: 'white',
  },
  statCard: {
    flex: 1,
    backgroundColor: '#f8fafc',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '500',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  loader: {
    marginTop: 40,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#64748b',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#94a3b8',
    textAlign: 'center',
    paddingHorizontal: 40,
  },
  periodGroup: {
    marginBottom: 24,
  },
  periodTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#64748b',
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  transactionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: 'white',
    borderRadius: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  transactionLeft: {
    flex: 1,
    marginRight: 12,
  },
  descriptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  transactionDescription: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    flex: 1,
  },
  recurringBadge: {
    backgroundColor: 'rgba(96, 165, 250, 0.15)',
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: 'rgba(96, 165, 250, 0.3)',
  },
  recurringBadgeText: {
    fontSize: 12,
  },
  transactionDate: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '500',
  },
  transactionAmount: {
    fontSize: 17,
    fontWeight: 'bold',
  },
  closeButton: {
    margin: 20,
    marginTop: 12,
    padding: 18,
    backgroundColor: '#e2e8f0',
    borderRadius: 14,
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#475569',
  },
});
