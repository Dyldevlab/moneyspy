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
import { LineChart } from 'react-native-gifted-charts';
import Animated, { FadeInDown } from 'react-native-reanimated';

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

  const savings = income - expenses;
  const savingsRate = income > 0 ? (savings / income) * 100 : 0;
  const topCategory = categorySpending[0];
  const totalSpent = categorySpending.reduce((sum, c) => sum + c.amount, 0);

  const netData = monthlyTrend.map((m) => ({
    value: m.income - m.expenses,
    label: m.month.split(' ')[0].slice(0, 3),
    dataPointText: '',
  }));

  if (loading && !refreshing) {
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.headerEyebrow}>Statistiques</Text>
          <Text style={styles.headerTitle}>Aperçu</Text>
        </View>
        <GraphsSkeleton />
      </ScrollView>
    );
  }

  if (error) {
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.headerEyebrow}>Statistiques</Text>
          <Text style={styles.headerTitle}>Aperçu</Text>
        </View>
        <ErrorState message={error} onRetry={() => refresh()} />
      </ScrollView>
    );
  }

  if (monthlyTrend.length === 0 && categorySpending.length === 0) {
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.headerEyebrow}>Statistiques</Text>
          <Text style={styles.headerTitle}>Aperçu</Text>
        </View>
        <EmptyState
          icon="chart.bar.fill"
          title="Pas encore de statistiques"
          description="Ajoute quelques transactions pour voir tes tendances et la répartition de tes dépenses."
          actionLabel="Ajouter une transaction"
          onAction={() => router.push('/add-transactions')}
        />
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
        <Text style={styles.headerEyebrow}>Statistiques</Text>
        <Text style={styles.headerTitle}>Aperçu</Text>
      </View>

      <View style={styles.dateRangeWrap}>
        <DateRangeSelector selected={currentDateRange} onSelect={setDateRange} />
      </View>

      <Animated.View
        entering={FadeInDown.duration(380).springify().damping(18)}
        style={styles.heroBlock}
      >
        <Text style={styles.heroLabel}>Bilan net</Text>
        <Text
          style={[
            styles.heroValue,
            { color: savings >= 0 ? theme.colors.success : theme.colors.danger },
          ]}
        >
          {savings >= 0 ? '+' : ''}
          {savings.toLocaleString('fr-FR', { maximumFractionDigits: 0 })}€
        </Text>
        <View style={styles.heroMetaRow}>
          <Text style={styles.heroMeta}>
            Solde {balance.toLocaleString('fr-FR', { maximumFractionDigits: 0 })}€
          </Text>
          <View style={styles.heroSeparator} />
          <Text style={styles.heroMeta}>
            Taux épargne {savingsRate.toFixed(0)}%
          </Text>
        </View>
      </Animated.View>

      <Animated.View
        entering={FadeInDown.duration(360).delay(80).springify().damping(20)}
        style={styles.kpiGrid}
      >
        <KPICell
          label="Revenus"
          value={`+${income.toLocaleString('fr-FR', { maximumFractionDigits: 0 })}€`}
          accent={theme.colors.success}
          theme={theme}
        />
        <KPICell
          label="Dépenses"
          value={`-${expenses.toLocaleString('fr-FR', { maximumFractionDigits: 0 })}€`}
          accent={theme.colors.danger}
          theme={theme}
        />
        <KPICell
          label="Économisé"
          value={`${savings.toLocaleString('fr-FR', { maximumFractionDigits: 0 })}€`}
          accent={savings >= 0 ? theme.colors.success : theme.colors.danger}
          theme={theme}
        />
        <KPICell
          label="Top poste"
          value={topCategory ? topCategory.categoryName : '—'}
          subValue={
            topCategory
              ? `${topCategory.amount.toLocaleString('fr-FR', { maximumFractionDigits: 0 })}€`
              : ''
          }
          theme={theme}
        />
      </Animated.View>

      {monthlyTrend.length > 0 && (
        <Animated.View
          entering={FadeInDown.duration(360).delay(160).springify().damping(20)}
          style={styles.section}
        >
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Évolution nette</Text>
            <Text style={styles.sectionSubtitle}>6 derniers mois</Text>
          </View>
          <View style={styles.chartCard}>
            <LineChart
              data={netData}
              width={chartWidth}
              height={160}
              spacing={chartWidth / Math.max(monthlyTrend.length, 1) - 8}
              initialSpacing={10}
              endSpacing={10}
              color1={theme.colors.text}
              thickness={2}
              curved
              hideRules
              hideYAxisText
              xAxisColor={theme.colors.divider}
              xAxisLabelTextStyle={{ color: theme.colors.textTertiary, fontSize: 10, fontWeight: '600' }}
              yAxisColor="transparent"
              dataPointsColor1={theme.colors.text}
              dataPointsRadius={3}
              areaChart
              startFillColor1={theme.colors.text}
              startOpacity={0.15}
              endOpacity={0}
              isAnimated
              animationDuration={700}
            />
          </View>
        </Animated.View>
      )}

      {categorySpending.length > 0 && (
        <Animated.View
          entering={FadeInDown.duration(360).delay(240).springify().damping(20)}
          style={styles.section}
        >
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Répartition</Text>
            <Text style={styles.sectionSubtitle}>
              {totalSpent.toLocaleString('fr-FR', { maximumFractionDigits: 0 })}€ total
            </Text>
          </View>

          <View style={styles.breakdownCard}>
            {categorySpending.map((cat, index) => {
              const share = totalSpent > 0 ? (cat.amount / totalSpent) * 100 : 0;
              const isOver = cat.percentage >= 100;
              const isWarn = !isOver && cat.percentage >= 80;
              const trackColor = isOver
                ? theme.colors.danger
                : isWarn
                  ? theme.colors.warning
                  : (cat.categoryColor || theme.colors.text);

              return (
                <View
                  key={cat.categoryId}
                  style={[
                    styles.breakdownRow,
                    index === categorySpending.length - 1 && styles.breakdownRowLast,
                  ]}
                >
                  <View style={styles.breakdownTopRow}>
                    <Text style={styles.breakdownEmoji}>{cat.categoryIcon}</Text>
                    <Text style={styles.breakdownName} numberOfLines={1}>
                      {cat.categoryName}
                    </Text>
                    <Text style={styles.breakdownAmount}>
                      {cat.amount.toLocaleString('fr-FR', { maximumFractionDigits: 0 })}€
                    </Text>
                    <Text style={[styles.breakdownShare, { color: trackColor }]}>
                      {share.toFixed(0)}%
                    </Text>
                  </View>

                  <View style={styles.breakdownTrack}>
                    <View
                      style={[
                        styles.breakdownFill,
                        {
                          width: `${Math.min(share, 100)}%`,
                          backgroundColor: trackColor,
                        },
                      ]}
                    />
                  </View>

                  {cat.budget > 0 && (
                    <Text style={styles.breakdownBudget}>
                      {cat.percentage.toFixed(0)}% du budget · reste{' '}
                      {Math.max(cat.budget - cat.amount, 0).toLocaleString('fr-FR', {
                        maximumFractionDigits: 0,
                      })}€
                    </Text>
                  )}
                </View>
              );
            })}
          </View>
        </Animated.View>
      )}
    </ScrollView>
  );
}

function KPICell({
  label,
  value,
  subValue,
  accent,
  theme,
}: {
  label: string;
  value: string;
  subValue?: string;
  accent?: string;
  theme: ReturnType<typeof useTheme>['theme'];
}) {
  const styles = makeStyles(theme);
  return (
    <View style={styles.kpiCell}>
      <Text style={styles.kpiLabel}>{label}</Text>
      <Text
        style={[styles.kpiValue, accent ? { color: accent } : null]}
        numberOfLines={1}
      >
        {value}
      </Text>
      {subValue ? <Text style={styles.kpiSub}>{subValue}</Text> : null}
    </View>
  );
}

function makeStyles(theme: ReturnType<typeof useTheme>['theme']) {
  const { colors, spacing, radius } = theme;
  return StyleSheet.create({
    container: {
      flex: 1,
    },
    scrollContent: {
      paddingBottom: 120,
    },
    header: {
      paddingTop: 60,
      paddingHorizontal: spacing.xl,
      paddingBottom: spacing.lg,
    },
    headerEyebrow: {
      color: colors.textTertiary,
      fontSize: 11,
      fontWeight: '700',
      letterSpacing: 1.2,
      textTransform: 'uppercase',
      marginBottom: 4,
    },
    headerTitle: {
      color: colors.text,
      fontSize: 32,
      fontWeight: '800',
      letterSpacing: -0.5,
    },
    dateRangeWrap: {
      marginBottom: spacing.lg,
    },
    heroBlock: {
      paddingHorizontal: spacing.xl,
      paddingVertical: spacing.lg,
      marginHorizontal: spacing.xl,
      marginBottom: spacing.lg,
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
    },
    heroLabel: {
      color: colors.textTertiary,
      fontSize: 11,
      fontWeight: '700',
      letterSpacing: 1.2,
      textTransform: 'uppercase',
    },
    heroValue: {
      fontSize: 44,
      fontWeight: '800',
      letterSpacing: -1,
      marginTop: 4,
    },
    heroMetaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: spacing.sm,
      gap: spacing.sm,
    },
    heroMeta: {
      color: colors.textSecondary,
      fontSize: 12,
      fontWeight: '500',
    },
    heroSeparator: {
      width: 3,
      height: 3,
      borderRadius: 2,
      backgroundColor: colors.borderStrong,
    },
    kpiGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      paddingHorizontal: spacing.xl,
      gap: spacing.sm,
      marginBottom: spacing.xl,
    },
    kpiCell: {
      flexBasis: '48%',
      flexGrow: 1,
      backgroundColor: colors.surfaceSoft,
      borderRadius: radius.sm,
      borderWidth: 1,
      borderColor: colors.borderSoft,
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.md,
    },
    kpiLabel: {
      color: colors.textTertiary,
      fontSize: 10,
      fontWeight: '700',
      letterSpacing: 0.8,
      textTransform: 'uppercase',
      marginBottom: 4,
    },
    kpiValue: {
      color: colors.text,
      fontSize: 18,
      fontWeight: '700',
      letterSpacing: -0.3,
    },
    kpiSub: {
      color: colors.textTertiary,
      fontSize: 11,
      fontWeight: '500',
      marginTop: 2,
    },
    section: {
      paddingHorizontal: spacing.xl,
      marginBottom: spacing.xl,
    },
    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'baseline',
      justifyContent: 'space-between',
      marginBottom: spacing.md,
    },
    sectionTitle: {
      color: colors.text,
      fontSize: 14,
      fontWeight: '700',
      letterSpacing: 0.3,
      textTransform: 'uppercase',
    },
    sectionSubtitle: {
      color: colors.textTertiary,
      fontSize: 11,
      fontWeight: '600',
    },
    chartCard: {
      backgroundColor: colors.surface,
      borderRadius: radius.md,
      padding: spacing.lg,
      borderWidth: 1,
      borderColor: colors.border,
    },
    breakdownCard: {
      backgroundColor: colors.surface,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: spacing.lg,
    },
    breakdownRow: {
      paddingVertical: spacing.md,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.divider,
    },
    breakdownRowLast: {
      borderBottomWidth: 0,
    },
    breakdownTopRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      marginBottom: spacing.sm,
    },
    breakdownEmoji: {
      fontSize: 14,
      opacity: 0.85,
    },
    breakdownName: {
      flex: 1,
      color: colors.text,
      fontSize: 14,
      fontWeight: '600',
    },
    breakdownAmount: {
      color: colors.text,
      fontSize: 14,
      fontWeight: '700',
      letterSpacing: -0.3,
    },
    breakdownShare: {
      fontSize: 11,
      fontWeight: '700',
      minWidth: 36,
      textAlign: 'right',
    },
    breakdownTrack: {
      height: 3,
      backgroundColor: colors.divider,
      borderRadius: 2,
      overflow: 'hidden',
    },
    breakdownFill: {
      height: '100%',
      borderRadius: 2,
    },
    breakdownBudget: {
      color: colors.textTertiary,
      fontSize: 11,
      fontWeight: '500',
      marginTop: spacing.xs,
    },
  });
}
