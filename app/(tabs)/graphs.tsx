import { DateRangeSelector } from '@/components/DateRangeSelector';
import { useStatistics } from '@/hooks/useStatistics';
import { Dimensions, ScrollView, StyleSheet, Text, View, ActivityIndicator, RefreshControl } from 'react-native';
import { useState } from 'react';
import { LineChart, PieChart, BarChart } from 'react-native-chart-kit';

export default function GraphsScreen() {
  const {
    balance,
    income,
    expenses,
    monthlyTrend,
    categorySpending,
    loading,
    refresh,
    setDateRange,
    currentDateRange,
  } = useStatistics();

  const [refreshing, setRefreshing] = useState(false);
  const screenWidth = Dimensions.get('window').width;

  const onRefresh = async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  };

  const chartConfig = {
    backgroundColor: 'transparent',
    backgroundGradientFrom: 'rgba(255, 255, 255, 0.08)',
    backgroundGradientTo: 'rgba(255, 255, 255, 0.08)',
    decimalPlaces: 0,
    color: (opacity = 1) => `rgba(96, 165, 250, ${opacity})`,
    labelColor: (opacity = 1) => `rgba(255, 255, 255, ${opacity})`,
    style: {
      borderRadius: 16,
    },
    propsForDots: {
      r: '6',
      strokeWidth: '2',
      stroke: '#60a5fa',
    },
    propsForBackgroundLines: {
      strokeDasharray: '',
      stroke: 'rgba(255, 255, 255, 0.1)',
    },
  };

  // Préparer les données pour LineChart (tendance mensuelle)
  const lineChartData = monthlyTrend.length > 0 ? {
    labels: monthlyTrend.map(m => m.month.split(' ')[0]), // Juste le mois (Jan, Feb, etc.)
    datasets: [
      {
        data: monthlyTrend.map(m => m.income),
        color: (opacity = 1) => `rgba(16, 185, 129, ${opacity})`, // Vert pour revenus
        strokeWidth: 3,
      },
      {
        data: monthlyTrend.map(m => m.expenses),
        color: (opacity = 1) => `rgba(239, 68, 68, ${opacity})`, // Rouge pour dépenses
        strokeWidth: 3,
      },
    ],
    legend: ['Revenus', 'Dépenses']
  } : null;

  // Préparer les données pour PieChart (dépenses par catégorie)
  const pieChartData = categorySpending.slice(0, 5).map((cat, index) => {
    const colors = ['#60a5fa', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];
    return {
      name: cat.categoryName,
      amount: cat.amount,
      color: cat.categoryColor || colors[index % colors.length],
      legendFontColor: '#ffffff',
      legendFontSize: 14,
    };
  });

  // Préparer les données pour BarChart (budget vs réel)
  const barChartData = categorySpending.length > 0 ? {
    labels: categorySpending.slice(0, 4).map(c => c.categoryIcon),
    datasets: [
      {
        data: categorySpending.slice(0, 4).map(c => c.budget),
        color: (opacity = 1) => `rgba(96, 165, 250, ${opacity})`, // Bleu pour budget
      },
      {
        data: categorySpending.slice(0, 4).map(c => c.amount),
        color: (opacity = 1) => `rgba(239, 68, 68, ${opacity})`, // Rouge pour dépenses
      },
    ],
    legend: ['Budget', 'Dépensé']
  } : null;

  if (loading && !refreshing) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#60a5fa" />
        <Text style={styles.loadingText}>Chargement des statistiques...</Text>
      </View>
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
          tintColor="#fff"
        />
      }
    >
      {/* En-tête */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Statistiques</Text>
        <Text style={styles.headerSubtitle}>Analyse de vos finances</Text>
      </View>

      {/* Cartes récapitulatives */}
      <View style={styles.summaryContainer}>
        <View style={[styles.summaryCard, styles.balanceCard]}>
          <Text style={styles.summaryLabel}>Solde actuel</Text>
          <Text style={styles.summaryValue}>
            {balance.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €
          </Text>
        </View>

        <View style={styles.summaryRow}>
          <View style={[styles.summaryCard, styles.incomeCard]}>
            <Text style={styles.summaryLabel}>Revenus</Text>
            <Text style={[styles.summaryValue, styles.incomeValue]}>
              +{income.toLocaleString('fr-FR', { minimumFractionDigits: 0 })} €
            </Text>
          </View>

          <View style={[styles.summaryCard, styles.expenseCard]}>
            <Text style={styles.summaryLabel}>Dépenses</Text>
            <Text style={[styles.summaryValue, styles.expenseValue]}>
              -{expenses.toLocaleString('fr-FR', { minimumFractionDigits: 0 })} €
            </Text>
          </View>
        </View>
      </View>

      {/* Filtrage par dates */}
      <DateRangeSelector
        selected={currentDateRange}
        onSelect={setDateRange}
      />

      {/* Graphique de tendance mensuelle */}
      {lineChartData && (
        <View style={styles.chartContainer}>
          <Text style={styles.chartTitle}>📈 Tendance sur 6 mois</Text>
          <View style={styles.chartCard}>
            <LineChart
              data={lineChartData}
              width={screenWidth - 64}
              height={220}
              chartConfig={chartConfig}
              bezier
              style={styles.chart}
              withVerticalLabels={true}
              withHorizontalLabels={true}
              withDots={true}
              withShadow={false}
              withInnerLines={false}
              withOuterLines={false}
            />
          </View>
        </View>
      )}

      {/* Graphique camembert des dépenses par catégorie */}
      {pieChartData.length > 0 && (
        <View style={styles.chartContainer}>
          <Text style={styles.chartTitle}>💰 Répartition des dépenses</Text>
          <View style={styles.chartCard}>
            <PieChart
              data={pieChartData}
              width={screenWidth - 64}
              height={220}
              chartConfig={chartConfig}
              accessor="amount"
              backgroundColor="transparent"
              paddingLeft="15"
              center={[10, 0]}
              absolute
              style={styles.chart}
            />
          </View>
        </View>
      )}

      {/* Graphique à barres Budget vs Réel */}
      {barChartData && categorySpending.length > 0 && (
        <View style={styles.chartContainer}>
          <Text style={styles.chartTitle}>📊 Budget vs Dépenses</Text>
          <View style={styles.chartCard}>
            <BarChart
              data={barChartData}
              width={screenWidth - 64}
              height={220}
              chartConfig={chartConfig}
              style={styles.chart}
              showValuesOnTopOfBars={false}
              withInnerLines={false}
              yAxisLabel=""
              yAxisSuffix="€"
              fromZero={true}
            />
            <View style={styles.barLegend}>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: '#60a5fa' }]} />
                <Text style={styles.legendText}>Budget alloué</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: '#ef4444' }]} />
                <Text style={styles.legendText}>Dépenses réelles</Text>
              </View>
            </View>
          </View>
        </View>
      )}

      {/* Liste détaillée des catégories */}
      {categorySpending.length > 0 && (
        <View style={styles.chartContainer}>
          <Text style={styles.chartTitle}>🏷️ Détail par catégorie</Text>
          <View style={styles.chartCard}>
            {categorySpending.map((cat, index) => (
              <View key={index} style={styles.categoryRow}>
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
                            backgroundColor: cat.categoryColor || '#60a5fa',
                          },
                        ]}
                      />
                    </View>
                  </View>
                </View>
                <View style={styles.categoryAmounts}>
                  <Text style={styles.categoryAmount}>
                    {cat.amount.toFixed(0)} €
                  </Text>
                  <Text style={[
                    styles.categoryPercentage,
                    cat.percentage >= 100 ? styles.overBudget :
                    cat.percentage >= 80 ? styles.nearBudget : styles.underBudget
                  ]}>
                    {cat.percentage.toFixed(0)}%
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* Message si pas de données */}
      {monthlyTrend.length === 0 && categorySpending.length === 0 && (
        <View style={styles.emptyState}>
          <Text style={styles.emptyIcon}>📊</Text>
          <Text style={styles.emptyTitle}>Pas encore de statistiques</Text>
          <Text style={styles.emptySubtitle}>
            Ajoutez des transactions pour voir vos graphiques
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#fff',
    fontSize: 16,
    marginTop: 12,
  },
  header: {
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  headerTitle: {
    color: '#fff',
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  headerSubtitle: {
    color: '#cbd5e1',
    fontSize: 16,
  },
  summaryContainer: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  summaryCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 20,
    padding: 20,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
  },
  balanceCard: {
    alignItems: 'center',
  },
  summaryRow: {
    flexDirection: 'row',
    gap: 12,
  },
  incomeCard: {
    flex: 1,
  },
  expenseCard: {
    flex: 1,
  },
  summaryLabel: {
    color: '#cbd5e1',
    fontSize: 14,
    marginBottom: 8,
  },
  summaryValue: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
  },
  incomeValue: {
    color: '#10b981',
  },
  expenseValue: {
    color: '#ef4444',
  },
  chartContainer: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  chartTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  chartCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
    alignItems: 'center',
  },
  chart: {
    marginVertical: 8,
    borderRadius: 16,
  },
  barLegend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 24,
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  legendText: {
    color: '#fff',
    fontSize: 12,
  },
  categoryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  categoryInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  categoryIcon: {
    fontSize: 24,
  },
  categoryDetails: {
    flex: 1,
  },
  categoryName: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 4,
  },
  progressBarContainer: {
    width: '100%',
    height: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    borderRadius: 3,
  },
  categoryAmounts: {
    alignItems: 'flex-end',
  },
  categoryAmount: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  categoryPercentage: {
    fontSize: 11,
    fontWeight: '600',
  },
  overBudget: {
    color: '#ef4444',
  },
  nearBudget: {
    color: '#f59e0b',
  },
  underBudget: {
    color: '#10b981',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 80,
  },
  emptyIcon: {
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
