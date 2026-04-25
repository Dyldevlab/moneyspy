import { DateRangeSelector } from '@/components/DateRangeSelector';
import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { GraphsSkeleton } from '@/components/Skeleton';
import { useTheme } from '@/contexts/ThemeContext';
import { useStatistics } from '@/hooks/useStatistics';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  Dimensions,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { BarChart, LineChart, PieChart } from 'react-native-gifted-charts';

export default function GraphsScreen() {
  const { theme } = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);

  const {
    balance,
    income,
    expenses,
    monthlyTrend,
    categorySpending,
    loading,
    error,
    refresh,
    setDateRange,
    currentDateRange,
  } = useStatistics();

  const [refreshing, setRefreshing] = useState(false);
  const screenWidth = Dimensions.get('window').width;
  const chartWidth = screenWidth - 96;

  const onRefresh = async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  };

  // ─── Données LineChart : tendance 6 mois ───
  const incomeData = monthlyTrend.map(m => ({
    value: m.income,
    label: m.month.split(' ')[0].slice(0, 3),
    dataPointText: '',
  }));
  const expensesData = monthlyTrend.map(m => ({
    value: m.expenses,
    label: m.month.split(' ')[0].slice(0, 3),
    dataPointText: '',
  }));

  // ─── Données PieChart : répartition dépenses (top 5) ───
  const fallbackColors = [
    theme.colors.primary,
    theme.colors.success,
    theme.colors.warning,
    theme.colors.danger,
    '#8b5cf6',
  ];
  const top5 = categorySpending.slice(0, 5);
  const totalTop5 = top5.reduce((sum, c) => sum + c.amount, 0);
  const pieData = top5.map((cat, index) => ({
    value: cat.amount,
    color: cat.categoryColor || fallbackColors[index % fallbackColors.length],
    text: totalTop5 > 0 ? `${Math.round((cat.amount / totalTop5) * 100)}%` : '',
  }));

  // ─── Données BarChart : top 4 catégories budget vs dépensé ───
  const top4 = categorySpending.slice(0, 4);
  const barData = top4.flatMap((cat, index) => [
    {
      value: cat.budget,
      label: cat.categoryIcon,
      labelTextStyle: { fontSize: 16 },
      spacing: 2,
      frontColor: theme.colors.primary,
    },
    {
      value: cat.amount,
      frontColor: theme.colors.danger,
      spacing: index === top4.length - 1 ? 0 : 24,
    },
  ]);

  const maxBarValue = Math.max(
    ...top4.flatMap(c => [c.budget, c.amount]),
    1
  );

  if (loading && !refreshing) {
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Statistiques</Text>
          <Text style={styles.headerSubtitle}>Analyse de vos finances</Text>
        </View>
        <GraphsSkeleton />
      </ScrollView>
    );
  }

  if (error) {
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Statistiques</Text>
        </View>
        <ErrorState message={error} onRetry={() => refresh()} />
      </ScrollView>
    );
  }

  return (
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
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Statistiques</Text>
        <Text style={styles.headerSubtitle}>Analyse de vos finances</Text>
      </View>

      <View style={styles.summaryContainer}>
        <View style={styles.balanceCard}>
          <Text style={styles.summaryLabel}>Solde actuel</Text>
          <Text style={styles.summaryValue}>
            {balance.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €
          </Text>
        </View>

        <View style={styles.summaryRow}>
          <View style={[styles.miniCard, { backgroundColor: theme.colors.successSoft }]}>
            <Text style={[styles.miniLabel, { color: theme.colors.success }]}>Revenus</Text>
            <Text style={[styles.miniValue, { color: theme.colors.success }]}>
              +{income.toLocaleString('fr-FR', { minimumFractionDigits: 0 })} €
            </Text>
          </View>

          <View style={[styles.miniCard, { backgroundColor: theme.colors.dangerSoft }]}>
            <Text style={[styles.miniLabel, { color: theme.colors.danger }]}>Dépenses</Text>
            <Text style={[styles.miniValue, { color: theme.colors.danger }]}>
              -{expenses.toLocaleString('fr-FR', { minimumFractionDigits: 0 })} €
            </Text>
          </View>
        </View>
      </View>

      <DateRangeSelector selected={currentDateRange} onSelect={setDateRange} />

      {monthlyTrend.length > 0 && (
        <View style={styles.chartContainer}>
          <Text style={styles.chartTitle}>Tendance sur 6 mois</Text>
          <View style={styles.chartCard}>
            <LineChart
              data={incomeData}
              data2={expensesData}
              width={chartWidth}
              height={200}
              spacing={chartWidth / Math.max(monthlyTrend.length, 1) - 8}
              initialSpacing={10}
              endSpacing={10}
              color1={theme.colors.success}
              color2={theme.colors.danger}
              thickness={3}
              curved
              hideRules
              hideYAxisText
              xAxisColor={theme.colors.divider}
              xAxisLabelTextStyle={{ color: theme.colors.textTertiary, fontSize: 11 }}
              yAxisColor="transparent"
              dataPointsColor1={theme.colors.success}
              dataPointsColor2={theme.colors.danger}
              dataPointsRadius={4}
              areaChart
              startFillColor1={theme.colors.success}
              startFillColor2={theme.colors.danger}
              startOpacity={0.2}
              endOpacity={0}
              isAnimated
              animationDuration={800}
            />
            <View style={styles.legend}>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: theme.colors.success }]} />
                <Text style={styles.legendText}>Revenus</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: theme.colors.danger }]} />
                <Text style={styles.legendText}>Dépenses</Text>
              </View>
            </View>
          </View>
        </View>
      )}

      {pieData.length > 0 && (
        <View style={styles.chartContainer}>
          <Text style={styles.chartTitle}>Répartition des dépenses</Text>
          <View style={[styles.chartCard, styles.pieCard]}>
            <PieChart
              data={pieData}
              radius={90}
              innerRadius={56}
              donut
              showText
              textColor={theme.colors.textOnPrimary}
              textSize={11}
              fontWeight="700"
              centerLabelComponent={() => (
                <View style={styles.pieCenter}>
                  <Text style={styles.pieCenterLabel}>Total</Text>
                  <Text style={styles.pieCenterValue}>
                    {totalTop5.toFixed(0)}€
                  </Text>
                </View>
              )}
              isAnimated
              animationDuration={600}
            />
            <View style={styles.pieLegend}>
              {top5.map((cat, idx) => (
                <View key={cat.categoryId} style={styles.pieLegendRow}>
                  <View
                    style={[
                      styles.legendDot,
                      { backgroundColor: cat.categoryColor || fallbackColors[idx % fallbackColors.length] },
                    ]}
                  />
                  <Text style={styles.pieLegendText} numberOfLines={1}>
                    {cat.categoryIcon} {cat.categoryName}
                  </Text>
                  <Text style={styles.pieLegendAmount}>{cat.amount.toFixed(0)}€</Text>
                </View>
              ))}
            </View>
          </View>
        </View>
      )}

      {top4.length > 0 && (
        <View style={styles.chartContainer}>
          <Text style={styles.chartTitle}>Budget vs Dépenses</Text>
          <View style={styles.chartCard}>
            <BarChart
              data={barData}
              width={chartWidth}
              height={180}
              barWidth={18}
              barBorderRadius={6}
              maxValue={maxBarValue * 1.15}
              hideRules
              xAxisColor={theme.colors.divider}
              xAxisLabelTextStyle={{ color: theme.colors.textTertiary, fontSize: 11 }}
              yAxisColor="transparent"
              hideYAxisText
              isAnimated
              animationDuration={600}
            />
            <View style={styles.legend}>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: theme.colors.primary }]} />
                <Text style={styles.legendText}>Budget</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: theme.colors.danger }]} />
                <Text style={styles.legendText}>Dépensé</Text>
              </View>
            </View>
          </View>
        </View>
      )}

      {categorySpending.length > 0 && (
        <View style={styles.chartContainer}>
          <Text style={styles.chartTitle}>Détail par catégorie</Text>
          <View style={styles.chartCard}>
            {categorySpending.map((cat, index) => {
              const statusColor =
                cat.percentage >= 100
                  ? theme.colors.danger
                  : cat.percentage >= 80
                  ? theme.colors.warning
                  : theme.colors.success;
              return (
                <View
                  key={cat.categoryId}
                  style={[
                    styles.categoryRow,
                    index === categorySpending.length - 1 && styles.categoryRowLast,
                  ]}
                >
                  <View style={styles.categoryInfo}>
                    <Text style={styles.categoryIcon}>{cat.categoryIcon}</Text>
                    <View style={styles.categoryDetails}>
                      <Text style={styles.categoryName}>{cat.categoryName}</Text>
                      <View style={styles.progressBarContainer}>
                        <View
                          style={[
                            styles.progressBar,
                            {
                              width: `${Math.min(cat.percentage, 100)}%`,
                              backgroundColor: cat.categoryColor || theme.colors.primary,
                            },
                          ]}
                        />
                      </View>
                    </View>
                  </View>
                  <View style={styles.categoryAmounts}>
                    <Text style={styles.categoryAmount}>{cat.amount.toFixed(0)} €</Text>
                    <Text style={[styles.categoryPercentage, { color: statusColor }]}>
                      {cat.percentage.toFixed(0)}%
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      )}

      {monthlyTrend.length === 0 && categorySpending.length === 0 && (
        <EmptyState
          icon="chart.bar.fill"
          title="Pas encore de statistiques"
          description="Ajoute quelques transactions pour voir tes tendances, ta répartition par catégorie et ton budget vs réel."
          actionLabel="Ajouter une transaction"
          onAction={() => router.push('/add-transactions')}
        />
      )}
    </ScrollView>
  );
}

function makeStyles(theme: ReturnType<typeof useTheme>['theme']) {
  const { colors, spacing, radius, shadows } = theme;
  return StyleSheet.create({
    container: {
      flex: 1,
    },
    scrollContent: {
      paddingBottom: 120,
    },
    loadingContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
    },
    loadingText: {
      color: colors.text,
      fontSize: 15,
      marginTop: spacing.md,
    },
    header: {
      paddingTop: 60,
      paddingHorizontal: spacing.xl,
      paddingBottom: spacing.lg,
    },
    headerTitle: {
      color: colors.text,
      fontSize: 32,
      fontWeight: '800',
      letterSpacing: -0.5,
      marginBottom: 2,
    },
    headerSubtitle: {
      color: colors.textSecondary,
      fontSize: 14,
    },
    summaryContainer: {
      paddingHorizontal: spacing.xl,
      marginBottom: spacing.xl,
    },
    balanceCard: {
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      paddingVertical: spacing.xl,
      paddingHorizontal: spacing.xl,
      marginBottom: spacing.md,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
    },
    summaryLabel: {
      color: colors.textTertiary,
      fontSize: 12,
      fontWeight: '600',
      letterSpacing: 1.2,
      textTransform: 'uppercase',
      marginBottom: 6,
    },
    summaryValue: {
      color: colors.text,
      fontSize: 32,
      fontWeight: '800',
    },
    summaryRow: {
      flexDirection: 'row',
      gap: spacing.md,
    },
    miniCard: {
      flex: 1,
      borderRadius: radius.md,
      padding: spacing.lg,
    },
    miniLabel: {
      fontSize: 11,
      fontWeight: '700',
      letterSpacing: 0.5,
      textTransform: 'uppercase',
      marginBottom: spacing.xs,
    },
    miniValue: {
      fontSize: 18,
      fontWeight: '700',
    },
    chartContainer: {
      paddingHorizontal: spacing.xl,
      marginBottom: spacing.xxl,
    },
    chartTitle: {
      color: colors.text,
      fontSize: 16,
      fontWeight: '700',
      marginBottom: spacing.md,
    },
    chartCard: {
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      padding: spacing.lg,
      borderWidth: 1,
      borderColor: colors.border,
    },
    pieCard: {
      alignItems: 'center',
    },
    pieCenter: {
      justifyContent: 'center',
      alignItems: 'center',
    },
    pieCenterLabel: {
      color: colors.textTertiary,
      fontSize: 11,
      fontWeight: '600',
    },
    pieCenterValue: {
      color: colors.text,
      fontSize: 20,
      fontWeight: '800',
    },
    pieLegend: {
      width: '100%',
      marginTop: spacing.lg,
      gap: spacing.sm,
    },
    pieLegendRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
    },
    pieLegendText: {
      flex: 1,
      color: colors.text,
      fontSize: 13,
      fontWeight: '500',
    },
    pieLegendAmount: {
      color: colors.textSecondary,
      fontSize: 13,
      fontWeight: '700',
    },
    legend: {
      flexDirection: 'row',
      justifyContent: 'center',
      gap: spacing.xxl,
      marginTop: spacing.md,
      paddingTop: spacing.md,
      borderTopWidth: 1,
      borderTopColor: colors.divider,
    },
    legendItem: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
    },
    legendDot: {
      width: 10,
      height: 10,
      borderRadius: radius.full,
    },
    legendText: {
      color: colors.textSecondary,
      fontSize: 12,
      fontWeight: '500',
    },
    categoryRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: spacing.md,
      borderBottomWidth: 1,
      borderBottomColor: colors.divider,
    },
    categoryRowLast: {
      borderBottomWidth: 0,
    },
    categoryInfo: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
      gap: spacing.md,
    },
    categoryIcon: {
      fontSize: 22,
    },
    categoryDetails: {
      flex: 1,
    },
    categoryName: {
      color: colors.text,
      fontSize: 14,
      fontWeight: '600',
      marginBottom: spacing.xs,
    },
    progressBarContainer: {
      width: '100%',
      height: 5,
      backgroundColor: colors.divider,
      borderRadius: radius.xs,
      overflow: 'hidden',
    },
    progressBar: {
      height: '100%',
      borderRadius: radius.xs,
    },
    categoryAmounts: {
      alignItems: 'flex-end',
    },
    categoryAmount: {
      color: colors.text,
      fontSize: 15,
      fontWeight: '700',
      marginBottom: 2,
    },
    categoryPercentage: {
      fontSize: 11,
      fontWeight: '700',
    },
    emptyState: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingVertical: 80,
    },
    emptyTitle: {
      color: colors.text,
      fontSize: 18,
      fontWeight: '700',
      marginBottom: spacing.sm,
    },
    emptySubtitle: {
      color: colors.textSecondary,
      fontSize: 14,
      textAlign: 'center',
      paddingHorizontal: spacing.xxxl,
    },
  });
}
