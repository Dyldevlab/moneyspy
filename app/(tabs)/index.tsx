import { BudgetAlerts } from "@/components/BudgetAlerts";
import { CategoryDetailsModal } from "@/components/CategoryDetailsModal";
import { ChangeIndicator } from "@/components/ChangeIndicator";
import MyDataTable from "@/components/DataTable";
import { DateRangeSelector } from "@/components/DateRangeSelector";
import { EditTransactionModal } from "@/components/EditTransactionModal";
import { EmptyState } from "@/components/EmptyState";
import { GoalModal } from "@/components/GoalModal";
import { GoalsCarousel } from "@/components/GoalsCarousel";
import { InsightsCarousel } from "@/components/InsightsCarousel";
import { HomeSkeleton } from "@/components/Skeleton";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useBudgetAlertNotifier } from "@/hooks/useBudgetAlertNotifier";
import { useInsights } from "@/hooks/useInsights";
import { useNotificationsBootstrap } from "@/hooks/useNotificationsBootstrap";
import { useSavingsGoals } from "@/hooks/useSavingsGoals";
import type { SavingsGoal } from "@/lib/supabase";
import { useTheme } from "@/contexts/ThemeContext";
import { useToast } from "@/contexts/ToastContext";
import { useCategories } from "@/hooks/useCategories";
import { useRecurringTransactions } from "@/hooks/useRecurringTransactions";
import { useStatistics } from "@/hooks/useStatistics";
import { useTransactions } from "@/hooks/useTransactions";
import { haptic } from "@/lib/haptics";
import { BudgetAlert } from "@/lib/supabase";
import { useFocusEffect } from "@react-navigation/native";
import { router } from 'expo-router';
import React, { useCallback, useMemo, useState } from "react";
import { Alert, Platform, RefreshControl, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Provider as PaperProvider } from "react-native-paper";

export default function HomeScreen() {
  const { theme } = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const toast = useToast();

  const {
    balance,
    income,
    expenses,
    incomeChangePct,
    expensesChangePct,
    budgetAlerts,
    loading: statsLoading,
    refresh: refreshStats,
    setDateRange,
    currentDateRange,
  } = useStatistics();

  const { transactions, loading: transLoading, fetchTransactions, deleteTransaction } = useTransactions();
  const { categories, loading: catLoading, fetchCategories } = useCategories();
  const { processRecurringTransactions } = useRecurringTransactions();
  const { insights } = useInsights();
  const { goals } = useSavingsGoals();
  useBudgetAlertNotifier(budgetAlerts);
  useNotificationsBootstrap();
  const [goalModalVisible, setGoalModalVisible] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);

  const [refreshing, setRefreshing] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState<any>(null);
  const [isEditModalVisible, setIsEditModalVisible] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<any>(null);
  const [isCategoryModalVisible, setIsCategoryModalVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const loading = statsLoading || transLoading || catLoading;

  // Au focus : on déclenche uniquement le traitement des récurrentes dues.
  // Les requêtes elles-mêmes sont gérées par TanStack Query (cache + invalidation auto).
  useFocusEffect(
    useCallback(() => {
      processRecurringTransactions();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])
  );

  const enrichedTransactions = useMemo(() => {
    return transactions.map(t => ({
      ...t,
      category: categories.find(c => c.id === t.category_id),
    }));
  }, [transactions, categories]);

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return enrichedTransactions;
    return enrichedTransactions.filter(t => {
      const desc = (t.description || '').toLowerCase();
      const cat = (t.category?.title || '').toLowerCase();
      return desc.includes(q) || cat.includes(q);
    });
  }, [enrichedTransactions, searchQuery]);

  const onRefresh = async () => {
    setRefreshing(true);
    await processRecurringTransactions();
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

  const handleDeleteTransaction = (transaction: any) => {
    haptic.warning();
    Alert.alert(
      'Supprimer la transaction',
      `Voulez-vous supprimer "${transaction.description?.replace(' (Récurrent)', '') || 'cette transaction'}" ?`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteTransaction(transaction.id);
              haptic.success();
              toast.success('Transaction supprimée');
              await refreshStats();
            } catch {
              haptic.error();
              toast.error('Impossible de supprimer');
            }
          },
        },
      ]
    );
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
            tintColor={theme.colors.primary}
            colors={[theme.colors.primary]}
            progressBackgroundColor={theme.colors.surfaceStrong}
          />
        }
      >
        {loading && !refreshing ? (
          <HomeSkeleton />
        ) : (
          <>
            <TouchableOpacity
              style={styles.settingsButton}
              onPress={() => router.push('/settings')}
              activeOpacity={0.7}
            >
              <IconSymbol name="gearshape.fill" size={20} color={theme.colors.text} />
            </TouchableOpacity>

            <View style={styles.balanceCard}>
              <Text style={styles.balanceLabel}>Solde</Text>
              <Text style={styles.balanceAmount}>
                {balance.toLocaleString('fr-FR', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2
                })} €
              </Text>

              <View style={styles.row}>
                <View style={[styles.statCard, { backgroundColor: theme.colors.successSoft }]}>
                  <View style={styles.statIconRow}>
                    <IconSymbol name="arrow.down" size={14} color={theme.colors.success} />
                    <Text style={[styles.statLabel, { color: theme.colors.success }]}>Entrées</Text>
                  </View>
                  <Text style={[styles.statValue, { color: theme.colors.success }]}>
                    +{income.toLocaleString('fr-FR', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2
                    })} €
                  </Text>
                  <ChangeIndicator pct={incomeChangePct} positiveIsGood />
                </View>
                <View style={[styles.statCard, { backgroundColor: theme.colors.dangerSoft }]}>
                  <View style={styles.statIconRow}>
                    <IconSymbol name="arrow.up" size={14} color={theme.colors.danger} />
                    <Text style={[styles.statLabel, { color: theme.colors.danger }]}>Sorties</Text>
                  </View>
                  <Text style={[styles.statValue, { color: theme.colors.danger }]}>
                    -{expenses.toLocaleString('fr-FR', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2
                    })} €
                  </Text>
                  <ChangeIndicator pct={expensesChangePct} positiveIsGood={false} />
                </View>
              </View>
            </View>

            <DateRangeSelector
              selected={currentDateRange}
              onSelect={setDateRange}
            />

            <BudgetAlerts alerts={budgetAlerts} onAlertPress={handleAlertPress} />

            <InsightsCarousel insights={insights} />

            <GoalsCarousel
              goals={goals}
              onGoalPress={(g) => {
                setEditingGoal(g);
                setGoalModalVisible(true);
              }}
              onAdd={() => {
                setEditingGoal(null);
                setGoalModalVisible(true);
              }}
            />

            {enrichedTransactions.length === 0 ? (
              <EmptyState
                icon="banknote"
                title="Aucune transaction"
                description="Logge ta première dépense ou ton premier revenu pour voir ton solde évoluer."
                actionLabel="Ajouter une transaction"
                onAction={() => router.push('/add-transactions')}
              />
            ) : (
              <>
                <View style={styles.transactionsHeader}>
                  <Text style={styles.transactionsTitle}>Transactions récentes</Text>
                  <Text style={styles.transactionsCount}>
                    {filteredTransactions.length}
                    {searchQuery ? ` sur ${enrichedTransactions.length}` : ''}
                  </Text>
                </View>

                <View style={styles.searchBarContainer}>
                  <View style={styles.searchBar}>
                    <IconSymbol name="magnifyingglass" size={16} color={theme.colors.textTertiary} />
                    <TextInput
                      style={styles.searchInput}
                      value={searchQuery}
                      onChangeText={setSearchQuery}
                      placeholder="Rechercher (description, catégorie)"
                      placeholderTextColor={theme.colors.textMuted}
                      autoCorrect={false}
                      returnKeyType="search"
                      clearButtonMode="while-editing"
                    />
                    {searchQuery.length > 0 && Platform.OS !== 'ios' && (
                      <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={8}>
                        <IconSymbol name="xmark" size={14} color={theme.colors.textTertiary} />
                      </TouchableOpacity>
                    )}
                  </View>
                </View>

                {filteredTransactions.length === 0 ? (
                  <View style={styles.noResults}>
                    <Text style={styles.noResultsText}>Aucun résultat pour « {searchQuery} »</Text>
                  </View>
                ) : (
                  <MyDataTable
                    items={filteredTransactions}
                    onTransactionPress={handleTransactionPress}
                    onDelete={handleDeleteTransaction}
                  />
                )}
              </>
            )}
          </>
        )}

        <TouchableOpacity
          style={styles.floatingButton}
          onPress={() => router.push("/add-transactions")}
          activeOpacity={0.85}
        >
          <IconSymbol name="plus" size={28} color={theme.colors.textOnPrimary} weight="bold" />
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

      <GoalModal
        visible={goalModalVisible}
        onClose={() => {
          setGoalModalVisible(false);
          setEditingGoal(null);
        }}
        goal={editingGoal}
      />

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

function makeStyles(theme: ReturnType<typeof useTheme>['theme']) {
  const { colors, spacing, radius, shadows } = theme;
  return StyleSheet.create({
    container: {
      flex: 1,
    },
    scrollContent: {
      flexGrow: 1,
      paddingBottom: 120,
    },
    loadingContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingTop: 100,
    },
    loadingText: {
      color: colors.text,
      fontSize: 16,
      marginTop: spacing.md,
    },
    settingsButton: {
      position: 'absolute',
      top: 56,
      right: spacing.xl,
      width: 40,
      height: 40,
      borderRadius: radius.full,
      backgroundColor: colors.surface,
      justifyContent: 'center',
      alignItems: 'center',
      zIndex: 100,
      borderWidth: 1,
      borderColor: colors.border,
    },
    balanceCard: {
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      marginHorizontal: spacing.xl,
      marginTop: 110,
      padding: spacing.xl,
      borderWidth: 1,
      borderColor: colors.border,
    },
    balanceLabel: {
      color: colors.textTertiary,
      fontSize: 12,
      fontWeight: '600',
      textAlign: 'center',
      letterSpacing: 1.2,
      textTransform: 'uppercase',
    },
    balanceAmount: {
      color: colors.text,
      fontSize: 40,
      fontWeight: '800',
      textAlign: 'center',
      marginTop: 6,
      marginBottom: spacing.lg,
    },
    row: {
      flexDirection: "row",
      gap: spacing.md,
    },
    statCard: {
      flex: 1,
      borderRadius: radius.md,
      padding: spacing.md,
    },
    statIconRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
      marginBottom: spacing.xs,
    },
    statLabel: {
      fontSize: 11,
      fontWeight: '600',
      letterSpacing: 0.5,
      textTransform: 'uppercase',
    },
    statValue: {
      fontSize: 18,
      fontWeight: '700',
    },
    floatingButton: {
      position: 'absolute',
      bottom: 110,
      right: spacing.xxl,
      width: 60,
      height: 60,
      borderRadius: radius.full,
      backgroundColor: colors.primary,
      justifyContent: 'center',
      alignItems: 'center',
      ...shadows.button,
    },
    transactionsHeader: {
      paddingHorizontal: spacing.xl,
      paddingTop: spacing.lg,
      paddingBottom: spacing.sm,
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    searchBarContainer: {
      paddingHorizontal: spacing.xl,
      paddingBottom: spacing.md,
    },
    searchBar: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      backgroundColor: colors.surface,
      borderRadius: radius.sm,
      paddingHorizontal: spacing.md,
      borderWidth: 1,
      borderColor: colors.border,
    },
    searchInput: {
      flex: 1,
      paddingVertical: 10,
      color: colors.text,
      fontSize: 14,
    },
    noResults: {
      paddingVertical: spacing.xxxl,
      alignItems: 'center',
    },
    noResultsText: {
      color: colors.textTertiary,
      fontSize: 13,
    },
    transactionsTitle: {
      color: colors.text,
      fontSize: 18,
      fontWeight: '700',
    },
    transactionsCount: {
      color: colors.textTertiary,
      fontSize: 13,
      fontWeight: '500',
    },
    emptyState: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingVertical: 80,
      paddingHorizontal: spacing.xxxl,
    },
    emptyIconCircle: {
      width: 80,
      height: 80,
      borderRadius: radius.full,
      backgroundColor: colors.primarySoft,
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: spacing.xl,
    },
    emptyTitle: {
      color: colors.text,
      fontSize: 20,
      fontWeight: '700',
      marginBottom: spacing.sm,
    },
    emptySubtitle: {
      color: colors.textSecondary,
      fontSize: 14,
      textAlign: 'center',
      lineHeight: 20,
    },
  });
}
