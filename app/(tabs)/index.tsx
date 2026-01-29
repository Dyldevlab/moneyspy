import MyDataTable from "@/components/DataTable";
import { BudgetAlerts } from "@/components/BudgetAlerts";
import { CategoryDetailsModal } from "@/components/CategoryDetailsModal";
import { DateRangeSelector } from "@/components/DateRangeSelector";
import { EditTransactionModal } from "@/components/EditTransactionModal";
import { useCategories } from "@/hooks/useCategories";
import { useRecurringTransactions } from "@/hooks/useRecurringTransactions";
import { useStatistics, BudgetAlert } from "@/hooks/useStatistics";
import { useTransactions } from "@/hooks/useTransactions";
import { useFocusEffect } from "@react-navigation/native";
import { router } from 'expo-router';
import React, { useCallback, useMemo, useState } from "react";
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Provider as PaperProvider } from "react-native-paper";

export default function HomeScreen() {
  const {
    balance,
    income,
    expenses,
    budgetAlerts,
    loading: statsLoading,
    refresh: refreshStats,
    setDateRange,
    currentDateRange,
  } = useStatistics();

  const { transactions, loading: transLoading, fetchTransactions } = useTransactions();
  const { categories, loading: catLoading, fetchCategories } = useCategories();
  const { processRecurringTransactions } = useRecurringTransactions();

  const [refreshing, setRefreshing] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState<any>(null);
  const [isEditModalVisible, setIsEditModalVisible] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<any>(null);
  const [isCategoryModalVisible, setIsCategoryModalVisible] = useState(false);

  const loading = statsLoading || transLoading || catLoading;

  // Recharger les données quand l'écran revient au focus
  useFocusEffect(
    useCallback(() => {
      const loadData = async () => {
        await processRecurringTransactions(); // Traiter les transactions récurrentes dues
        fetchTransactions();
        fetchCategories();
        refreshStats();
      };
      loadData();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])
  );

  // Enrichir les transactions avec les informations de catégorie
  const enrichedTransactions = useMemo(() => {
    return transactions.map(t => ({
      ...t,
      category: categories.find(c => c.id === t.category_id),
    }));
  }, [transactions, categories]);

  const onRefresh = async () => {
    setRefreshing(true);
    await processRecurringTransactions(); // Traiter les transactions récurrentes
    await Promise.all([
      refreshStats(),
      fetchTransactions(),
      fetchCategories(),
    ]);
    setRefreshing(false);
  };

  const handleTransactionPress = (transaction: any) => {
    setSelectedTransaction(transaction);
    setIsEditModalVisible(true);
  };

  const handleModalClose = () => {
    setIsEditModalVisible(false);
    setSelectedTransaction(null);
  };

  const handleTransactionUpdate = async () => {
    await fetchTransactions();
    await refreshStats();
  };

  const handleAlertPress = (alert: BudgetAlert) => {
    const category = categories.find(c => c.id === alert.categoryId);
    if (category) {
      setSelectedCategory(category);
      setIsCategoryModalVisible(true);
    }
  };

  return (
    <PaperProvider>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#fff"
          />
        }
      >
        {loading && !refreshing ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#60a5fa" />
            <Text style={styles.loadingText}>Chargement...</Text>
          </View>
        ) : (
          <>
            {/* Bouton Paramètres */}
            <TouchableOpacity
              style={styles.settingsButton}
              onPress={() => router.push('/settings')}
            >
              <Text style={styles.settingsIcon}>⚙️</Text>
            </TouchableOpacity>

            <View style={styles.money}>
              <View style={styles.TitleContainer}>
                <Text style={styles.titleText}>Solde</Text>
                <Text style={styles.amountText}>
                  {balance.toLocaleString('fr-FR', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2
                  })} €
                </Text>
              </View>

              <View style={styles.row}>
                <View style={styles.BottomContainer}>
                  <Text style={styles.label}>Entrée d'argent</Text>
                  <Text style={[styles.value, styles.positiveValue]}>
                    +{income.toLocaleString('fr-FR', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2
                    })} €
                  </Text>
                </View>
                <View style={styles.BottomContainer}>
                  <Text style={styles.label}>Sortie d'argent</Text>
                  <Text style={[styles.value, styles.negativeValue]}>
                    -{expenses.toLocaleString('fr-FR', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2
                    })} €
                  </Text>
                </View>
              </View>
            </View>

            {/* Filtrage par dates */}
            <DateRangeSelector
              selected={currentDateRange}
              onSelect={setDateRange}
            />

            {/* Alertes budget */}
            <BudgetAlerts alerts={budgetAlerts} onAlertPress={handleAlertPress} />

            {enrichedTransactions.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyText}>📊</Text>
                <Text style={styles.emptyTitle}>Aucune transaction</Text>
                <Text style={styles.emptySubtitle}>
                  Commencez par ajouter votre première transaction
                </Text>
              </View>
            ) : (
              <>
                <View style={styles.transactionsHeader}>
                  <Text style={styles.transactionsTitle}>Transactions récentes</Text>
                  <Text style={styles.transactionsCount}>
                    {enrichedTransactions.length} transaction{enrichedTransactions.length > 1 ? 's' : ''}
                  </Text>
                </View>
                <MyDataTable
                  items={enrichedTransactions}
                  onTransactionPress={handleTransactionPress}
                />
              </>
            )}
          </>
        )}

        <TouchableOpacity
          style={styles.floatingButton}
          onPress={() => router.push("/add-transactions")}
          activeOpacity={0.8}
        >
          <Text style={styles.floatingButtonText}>+</Text>
        </TouchableOpacity>
      </ScrollView>

      {selectedTransaction && (
        <EditTransactionModal
          visible={isEditModalVisible}
          onClose={handleModalClose}
          transaction={selectedTransaction}
          onSuccess={handleTransactionUpdate}
        />
      )}

      {selectedCategory && (
        <CategoryDetailsModal
          visible={isCategoryModalVisible}
          onClose={() => {
            setIsCategoryModalVisible(false);
            setSelectedCategory(null);
          }}
          category={{
            id: selectedCategory.id,
            title: selectedCategory.title,
            icon: selectedCategory.icon,
            color: selectedCategory.color,
            budget: selectedCategory.budget,
          }}
          onEdit={() => {
            setIsCategoryModalVisible(false);
            // Optionnel : naviguer vers l'écran de modification de catégorie
          }}
          onDelete={() => {
            setIsCategoryModalVisible(false);
          }}
          onTransactionChange={fetchCategories}
        />
      )}
    </PaperProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 100,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
  },
  loadingText: {
    color: '#fff',
    fontSize: 16,
    marginTop: 12,
  },
  settingsButton: {
    position: 'absolute',
    top: 60,
    right: 20,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 100,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  settingsIcon: {
    fontSize: 20,
  },
  money: {
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderRadius: 24,
    margin: "10%",
    marginTop: "20%",
    padding: 20,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.18)",
  },
  TitleContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 10,
    paddingBottom: 20,
  },
  titleText: {
    color: "#cbd5e1",
    fontSize: 16,
    marginBottom: 10,
  },
  amountText: {
    color: "#fff",
    fontSize: 36,
    fontWeight: "bold",
  },
  floatingButton: {
    position: 'absolute',
    bottom: 30,
    right: 30,
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#60a5fa',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
    shadowColor: '#60a5fa',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
  },
  floatingButtonText: {
    fontSize: 32,
    color: '#fff',
    fontWeight: 'bold',
    marginTop: -2,
  },
  row: {
    flexDirection: "row",
    gap: 15,
    paddingHorizontal: 10,
  },
  BottomContainer: {
    flex: 1,
    backgroundColor: "rgba(255, 255, 255, 0.12)",
    borderRadius: 16,
    padding: 15,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.18)",
  },
  label: {
    color: "#cbd5e1",
    fontSize: 12,
    marginBottom: 8,
  },
  value: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
  },
  positiveValue: {
    color: "#10b981",
  },
  negativeValue: {
    color: "#ef4444",
  },
  transactionsHeader: {
    paddingHorizontal: "10%",
    paddingVertical: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  transactionsTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  transactionsCount: {
    color: '#cbd5e1',
    fontSize: 14,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 8,
  },
  emptySubtitle: {
    color: '#cbd5e1',
    fontSize: 14,
    textAlign: 'center',
    paddingHorizontal: 40,
  },
});
