import { CurrencySelector } from '@/components/CurrencySelector';
import { RecurringTransactionModal } from '@/components/RecurringTransactionModal';
import { ThemeToggle } from '@/components/ThemeToggle';
import { useRecurringTransactions } from '@/hooks/useRecurringTransactions';
import { useTransactions } from '@/hooks/useTransactions';
import { exportTransactionsToCSV, exportTransactionsToJSON } from '@/utils/exportTransactions';
import { useCategories } from '@/hooks/useCategories';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useState, useMemo } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

export default function SettingsScreen() {
  const { transactions } = useTransactions();
  const { categories } = useCategories();
  const {
    recurringTransactions,
    addRecurringTransaction,
    deleteRecurringTransaction,
  } = useRecurringTransactions();
  const [recurringModalVisible, setRecurringModalVisible] = useState(false);

  // Enrichir les transactions pour l'export
  const enrichedTransactions = useMemo(() => {
    return transactions.map(t => ({
      ...t,
      category: categories.find(c => c.id === t.category_id),
    }));
  }, [transactions, categories]);

  const handleExportCSV = async () => {
    try {
      await exportTransactionsToCSV(enrichedTransactions);
      Alert.alert('✅ Succès', 'Transactions exportées en CSV');
    } catch (error: any) {
      Alert.alert('❌ Erreur', error.message);
    }
  };

  const handleExportJSON = async () => {
    try {
      await exportTransactionsToJSON(transactions);
      Alert.alert('✅ Succès', 'Données exportées en JSON');
    } catch (error: any) {
      Alert.alert('❌ Erreur', error.message);
    }
  };

  const handleDeleteRecurring = (id: string, name: string) => {
    Alert.alert(
      'Supprimer la transaction récurrente',
      `Voulez-vous vraiment supprimer "${name}" ?`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteRecurringTransaction(id);
              Alert.alert('✅ Succès', 'Transaction récurrente supprimée');
            } catch (error) {
              Alert.alert('❌ Erreur', 'Impossible de supprimer');
            }
          },
        },
      ]
    );
  };

  return (
    <LinearGradient colors={['#0a0f1c', '#0d1b2a', '#1b263b', '#2d4059']} style={{ flex: 1 }}>
      <ScrollView style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Text style={styles.backText}>← Retour</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Paramètres</Text>
        </View>

        {/* Section Apparence */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🎨 Apparence</Text>
          <View style={styles.settingsRow}>
            <Text style={styles.settingLabel}>Thème</Text>
            <ThemeToggle />
          </View>
        </View>

        {/* Section Devise */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>💱 Devise</Text>
          <View style={styles.settingsRow}>
            <Text style={styles.settingLabel}>Devise actuelle</Text>
            <CurrencySelector />
          </View>
        </View>

        {/* Section Export */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📊 Export de données</Text>
          <TouchableOpacity style={styles.actionButton} onPress={handleExportCSV}>
            <Text style={styles.actionIcon}>📄</Text>
            <View style={styles.actionContent}>
              <Text style={styles.actionTitle}>Exporter en CSV</Text>
              <Text style={styles.actionDescription}>
                Format tableur pour {enrichedTransactions.length} transactions
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionButton} onPress={handleExportJSON}>
            <Text style={styles.actionIcon}>💾</Text>
            <View style={styles.actionContent}>
              <Text style={styles.actionTitle}>Exporter en JSON</Text>
              <Text style={styles.actionDescription}>Sauvegarde complète des données</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Section Transactions Récurrentes */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>🔄 Transactions Récurrentes</Text>
            <TouchableOpacity
              style={styles.addButton}
              onPress={() => setRecurringModalVisible(true)}
            >
              <Text style={styles.addButtonText}>+ Ajouter</Text>
            </TouchableOpacity>
          </View>

          {recurringTransactions.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>Aucune transaction récurrente</Text>
              <Text style={styles.emptySubtext}>
                Créez des transactions automatiques pour vos dépenses régulières (loyer, salaire,
                etc.)
              </Text>
            </View>
          ) : (
            recurringTransactions.map((rt, index) => {
              const category = categories.find(c => c.id === rt.category_id);
              return (
                <View key={index} style={styles.recurringCard}>
                  <View style={styles.recurringHeader}>
                    <Text style={styles.recurringIcon}>{category?.icon || '💰'}</Text>
                    <View style={styles.recurringInfo}>
                      <Text style={styles.recurringTitle}>{rt.description}</Text>
                      <Text style={styles.recurringFrequency}>
                        {rt.frequency === 'daily' && '📅 Quotidien'}
                        {rt.frequency === 'weekly' && '📆 Hebdomadaire'}
                        {rt.frequency === 'monthly' && '🗓️ Mensuel'}
                        {rt.frequency === 'yearly' && '📊 Annuel'}
                      </Text>
                      <Text style={styles.recurringNextDate}>
                        🔔 Prochaine : {new Date(rt.next_date).toLocaleDateString('fr-FR', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.recurringAmount,
                        rt.amount > 0 ? styles.positiveAmount : styles.negativeAmount,
                      ]}
                    >
                      {rt.amount > 0 ? '+' : ''}
                      {rt.amount.toFixed(2)} €
                    </Text>
                  </View>

                  <View style={styles.recurringActions}>
                    <View style={[styles.statusBadge, rt.is_active ? styles.activeBadge : styles.inactiveBadge]}>
                      <Text style={styles.statusText}>
                        {rt.is_active ? '✓ Actif' : '⏸ Inactif'}
                      </Text>
                    </View>
                    <TouchableOpacity
                      style={styles.deleteButton}
                      onPress={() => handleDeleteRecurring(rt.id!, rt.description)}
                    >
                      <Text style={styles.deleteText}>🗑️ Supprimer</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })
          )}
        </View>

        {/* Section À propos */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>ℹ️ À propos</Text>
          <View style={styles.infoCard}>
            <Text style={styles.infoTitle}>MoneySpy v2.0</Text>
            <Text style={styles.infoText}>
              Application de gestion budgétaire complète avec graphiques, alertes budget,
              transactions récurrentes et multi-devises.
            </Text>
            <Text style={styles.infoFooter}>
              Développé avec ❤️ par Claude Sonnet 4.5
            </Text>
          </View>
        </View>
      </ScrollView>

      <RecurringTransactionModal
        visible={recurringModalVisible}
        onClose={() => setRecurringModalVisible(false)}
        onSave={addRecurringTransaction}
      />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  backButton: {
    marginBottom: 10,
  },
  backText: {
    color: '#60a5fa',
    fontSize: 16,
    fontWeight: '600',
  },
  title: {
    color: '#fff',
    fontSize: 32,
    fontWeight: 'bold',
  },
  section: {
    paddingHorizontal: 20,
    marginBottom: 30,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  settingsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
  },
  settingLabel: {
    color: '#cbd5e1',
    fontSize: 16,
    fontWeight: '500',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
    marginBottom: 12,
    gap: 12,
  },
  actionIcon: {
    fontSize: 32,
  },
  actionContent: {
    flex: 1,
  },
  actionTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  actionDescription: {
    color: '#94a3b8',
    fontSize: 12,
  },
  addButton: {
    backgroundColor: '#60a5fa',
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  addButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  emptyState: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
  },
  emptyText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  emptySubtext: {
    color: '#94a3b8',
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
  },
  recurringCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
    marginBottom: 12,
  },
  recurringHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  recurringIcon: {
    fontSize: 32,
  },
  recurringInfo: {
    flex: 1,
  },
  recurringTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  recurringFrequency: {
    color: '#94a3b8',
    fontSize: 12,
    marginBottom: 4,
  },
  recurringNextDate: {
    color: '#60a5fa',
    fontSize: 11,
    fontWeight: '500',
  },
  recurringAmount: {
    fontSize: 18,
    fontWeight: '700',
  },
  positiveAmount: {
    color: '#10b981',
  },
  negativeAmount: {
    color: '#ef4444',
  },
  recurringActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusBadge: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  activeBadge: {
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
  },
  inactiveBadge: {
    backgroundColor: 'rgba(148, 163, 184, 0.2)',
  },
  statusText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  deleteButton: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
  },
  deleteText: {
    color: '#ef4444',
    fontSize: 12,
    fontWeight: '600',
  },
  infoCard: {
    backgroundColor: 'rgba(96, 165, 250, 0.1)',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(96, 165, 250, 0.3)',
  },
  infoTitle: {
    color: '#60a5fa',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  infoText: {
    color: '#cbd5e1',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12,
  },
  infoFooter: {
    color: '#94a3b8',
    fontSize: 12,
    fontStyle: 'italic',
  },
});
