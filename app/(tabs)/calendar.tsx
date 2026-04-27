import { EditTransactionModal } from '@/components/EditTransactionModal';
import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Theme, useTheme } from '@/contexts/ThemeContext';
import { useCategories } from '@/hooks/useCategories';
import { useTransactions } from '@/hooks/useTransactions';
import { haptic } from '@/lib/haptics';
import type { Transaction } from '@/lib/supabase';
import { startOfDay } from '@/utils/date';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  Dimensions,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

type EnrichedTx = Transaction & { category?: ReturnType<typeof useCategories>['categories'][number] };

const SCREEN_WIDTH = Dimensions.get('window').width;
const WEEKDAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

function buildMonthGrid(year: number, month: number): (Date | null)[] {
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  // ISO weekday : Mon=1 ... Sun=7
  const offset = ((firstDay.getDay() + 6) % 7); // index 0=Lun
  const grid: (Date | null)[] = [];

  for (let i = 0; i < offset; i++) grid.push(null);
  for (let d = 1; d <= lastDay.getDate(); d++) {
    grid.push(new Date(year, month, d));
  }
  while (grid.length % 7 !== 0) grid.push(null);
  return grid;
}

export default function CalendarScreen() {
  const { theme } = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);

  const { transactions, loading, error, fetchTransactions } = useTransactions();
  const { categories } = useCategories();

  const [refreshing, setRefreshing] = useState(false);
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDay, setSelectedDay] = useState<number | null>(startOfDay(new Date()));
  const [editingTx, setEditingTx] = useState<EnrichedTx | null>(null);

  const enriched = useMemo<EnrichedTx[]>(() => {
    return transactions.map((t) => ({
      ...t,
      category: categories.find((c) => c.id === t.category_id),
    }));
  }, [transactions, categories]);

  const dayTotals = useMemo(() => {
    const map = new Map<number, { income: number; expenses: number; count: number }>();
    for (const t of enriched) {
      const ts = startOfDay(new Date(t.transaction_date));
      const cur = map.get(ts) || { income: 0, expenses: 0, count: 0 };
      if (t.amount > 0) cur.income += t.amount;
      else cur.expenses += Math.abs(t.amount);
      cur.count += 1;
      map.set(ts, cur);
    }
    return map;
  }, [enriched]);

  const grid = useMemo(() => buildMonthGrid(cursor.getFullYear(), cursor.getMonth()), [cursor]);

  // Pour la heatmap : le max des dépenses du mois courant sert de référence
  // pour normaliser l'intensité de couleur de chaque cellule.
  const monthMaxExpenses = useMemo(() => {
    let max = 0;
    for (const cell of grid) {
      if (!cell) continue;
      const totals = dayTotals.get(startOfDay(cell));
      if (totals && totals.expenses > max) max = totals.expenses;
    }
    return max;
  }, [grid, dayTotals]);

  const monthTotals = useMemo(() => {
    let income = 0;
    let expenses = 0;
    for (const t of enriched) {
      const d = new Date(t.transaction_date);
      if (d.getFullYear() === cursor.getFullYear() && d.getMonth() === cursor.getMonth()) {
        if (t.amount > 0) income += t.amount;
        else expenses += Math.abs(t.amount);
      }
    }
    return { income, expenses, balance: income - expenses };
  }, [enriched, cursor]);

  const selectedDayTransactions = useMemo(() => {
    if (selectedDay === null) return [];
    return enriched
      .filter((t) => startOfDay(new Date(t.transaction_date)) === selectedDay)
      .sort(
        (a, b) =>
          new Date(b.transaction_date).getTime() - new Date(a.transaction_date).getTime()
      );
  }, [enriched, selectedDay]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchTransactions();
    setRefreshing(false);
  };

  const goPrevMonth = () => {
    haptic.selection();
    setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1));
    setSelectedDay(null);
  };

  const goNextMonth = () => {
    haptic.selection();
    setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1));
    setSelectedDay(null);
  };

  const goCurrentMonth = () => {
    haptic.light();
    const now = new Date();
    setCursor(new Date(now.getFullYear(), now.getMonth(), 1));
    setSelectedDay(startOfDay(now));
  };

  const monthLabel = cursor.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
  const today = startOfDay(new Date());

  if (loading && !refreshing) {
    return (
      <View style={[styles.container, styles.center]}>
        <Text style={styles.loadingText}>Chargement...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Calendrier</Text>
        </View>
        <ErrorState message={error} onRetry={() => fetchTransactions()} />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={theme.colors.primary}
          colors={[theme.colors.primary]}
        />
      }
    >
      <View style={styles.header}>
        <Text style={styles.title}>Calendrier</Text>
        <TouchableOpacity onPress={goCurrentMonth} hitSlop={8} activeOpacity={0.7}>
          <Text style={styles.todayLink}>Aujourd&apos;hui</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.summaryCard}>
        <View style={styles.summaryRow}>
          <View style={styles.summaryCol}>
            <Text style={styles.summaryLabel}>Revenus</Text>
            <Text style={[styles.summaryValue, { color: theme.colors.success }]}>
              +{monthTotals.income.toFixed(0)}€
            </Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryCol}>
            <Text style={styles.summaryLabel}>Dépenses</Text>
            <Text style={[styles.summaryValue, { color: theme.colors.danger }]}>
              -{monthTotals.expenses.toFixed(0)}€
            </Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryCol}>
            <Text style={styles.summaryLabel}>Solde</Text>
            <Text
              style={[
                styles.summaryValue,
                { color: monthTotals.balance >= 0 ? theme.colors.success : theme.colors.danger },
              ]}
            >
              {monthTotals.balance >= 0 ? '+' : ''}
              {monthTotals.balance.toFixed(0)}€
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.calendarCard}>
        <View style={styles.monthHeader}>
          <TouchableOpacity onPress={goPrevMonth} style={styles.navButton} activeOpacity={0.7}>
            <IconSymbol name="chevron.left" size={18} color={theme.colors.text} />
          </TouchableOpacity>
          <Text style={styles.monthLabel}>{monthLabel}</Text>
          <TouchableOpacity onPress={goNextMonth} style={styles.navButton} activeOpacity={0.7}>
            <IconSymbol name="chevron.right" size={18} color={theme.colors.text} />
          </TouchableOpacity>
        </View>

        <View style={styles.weekdaysRow}>
          {WEEKDAYS.map((d, i) => (
            <Text key={i} style={styles.weekday}>
              {d}
            </Text>
          ))}
        </View>

        <View style={styles.grid}>
          {grid.map((date, i) => {
            if (!date) {
              return <View key={i} style={styles.dayCell} />;
            }
            const ts = startOfDay(date);
            const totals = dayTotals.get(ts);
            const isToday = ts === today;
            const isSelected = ts === selectedDay;
            const isFuture = ts > today;

            // Intensité de la heatmap : 0 → 0.55 selon ratio dépenses / max du mois.
            // Easing en racine carrée pour mieux distinguer les petits jours.
            let heatOpacity = 0;
            if (totals && totals.expenses > 0 && monthMaxExpenses > 0) {
              const ratio = totals.expenses / monthMaxExpenses;
              heatOpacity = 0.12 + Math.sqrt(ratio) * 0.43;
            }
            const heatColor = `rgba(239, 68, 68, ${heatOpacity})`;
            const showIncomeDot = !!totals && totals.income > 0 && totals.expenses === 0;

            return (
              <TouchableOpacity
                key={i}
                style={styles.dayCell}
                onPress={() => {
                  haptic.selection();
                  setSelectedDay(ts);
                }}
                disabled={isFuture}
                activeOpacity={0.7}
              >
                {/* Fond heatmap : couche colorée derrière le numéro */}
                {heatOpacity > 0 && !isSelected && (
                  <View
                    style={[
                      StyleSheet.absoluteFillObject,
                      styles.heatLayer,
                      { backgroundColor: heatColor },
                    ]}
                  />
                )}
                {/* Aujourd'hui : ring discret au lieu de remplir */}
                {isToday && !isSelected && <View style={[StyleSheet.absoluteFillObject, styles.todayRing]} />}
                {/* Sélectionné : remplissage primary par-dessus tout */}
                {isSelected && <View style={[StyleSheet.absoluteFillObject, styles.dayCellSelected]} />}

                <Text
                  style={[
                    styles.dayNumber,
                    isFuture && { color: theme.colors.textMuted },
                    isSelected && { color: theme.colors.textOnPrimary },
                  ]}
                >
                  {date.getDate()}
                </Text>
                {showIncomeDot && (
                  <View
                    style={[
                      styles.incomeDot,
                      { backgroundColor: theme.colors.success },
                    ]}
                  />
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Légende de la heatmap */}
        {monthMaxExpenses > 0 && (
          <View style={styles.legendRow}>
            <Text style={styles.legendText}>Moins</Text>
            <View style={styles.legendScale}>
              {[0.12, 0.25, 0.38, 0.51].map((op, idx) => (
                <View
                  key={idx}
                  style={[styles.legendCell, { backgroundColor: `rgba(239, 68, 68, ${op})` }]}
                />
              ))}
            </View>
            <Text style={styles.legendText}>Plus</Text>
          </View>
        )}
      </View>

      <View style={styles.daySection}>
        <Text style={styles.daySectionTitle}>
          {selectedDay !== null
            ? new Date(selectedDay).toLocaleDateString('fr-FR', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
              })
            : 'Sélectionne un jour'}
        </Text>

        {selectedDayTransactions.length === 0 ? (
          <EmptyState
            icon="banknote"
            title="Pas de transaction ce jour"
            description="Sélectionne un autre jour ou logge une nouvelle transaction."
            actionLabel="Ajouter une transaction"
            onAction={() => router.push('/add-transactions')}
          />
        ) : (
          <View style={styles.txList}>
            {selectedDayTransactions.map((t, idx) => {
              const isPositive = t.amount >= 0;
              const isLast = idx === selectedDayTransactions.length - 1;
              return (
                <TouchableOpacity
                  key={t.id}
                  style={[styles.txRow, isLast && { borderBottomWidth: 0 }]}
                  onPress={() => setEditingTx(t)}
                  activeOpacity={0.7}
                >
                  <View style={styles.txIconBubble}>
                    <Text style={styles.txIcon}>{t.category?.icon || '💰'}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.txDescription} numberOfLines={1}>
                      {(t.description || '').replace(' (Récurrent)', '') || 'Sans description'}
                    </Text>
                    <Text style={styles.txCategory}>{t.category?.title || '—'}</Text>
                  </View>
                  <Text
                    style={[
                      styles.txAmount,
                      { color: isPositive ? theme.colors.success : theme.colors.danger },
                    ]}
                  >
                    {isPositive ? '+' : ''}
                    {t.amount.toFixed(2)} €
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </View>

      <EditTransactionModal
        visible={!!editingTx}
        onClose={() => setEditingTx(null)}
        transaction={editingTx}
        onSuccess={fetchTransactions}
      />
    </ScrollView>
  );
}

function makeStyles(theme: Theme) {
  const { colors, spacing, radius } = theme;
  const cellSize = (SCREEN_WIDTH - spacing.xl * 2 - spacing.lg * 2) / 7;

  return StyleSheet.create({
    container: {
      flex: 1,
    },
    content: {
      paddingBottom: 140,
    },
    center: {
      justifyContent: 'center',
      alignItems: 'center',
    },
    loadingText: {
      color: colors.text,
      fontSize: 14,
    },
    header: {
      paddingTop: 60,
      paddingHorizontal: spacing.xl,
      paddingBottom: spacing.lg,
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-end',
    },
    title: {
      color: colors.text,
      fontSize: 32,
      fontWeight: '800',
      letterSpacing: -0.5,
    },
    todayLink: {
      color: colors.primary,
      fontSize: 14,
      fontWeight: '700',
    },
    summaryCard: {
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      padding: spacing.lg,
      marginHorizontal: spacing.xl,
      marginBottom: spacing.lg,
      borderWidth: 1,
      borderColor: colors.border,
    },
    summaryRow: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    summaryCol: {
      flex: 1,
      alignItems: 'center',
    },
    summaryDivider: {
      width: 1,
      height: 32,
      backgroundColor: colors.divider,
    },
    summaryLabel: {
      color: colors.textTertiary,
      fontSize: 11,
      fontWeight: '600',
      letterSpacing: 0.5,
      textTransform: 'uppercase',
      marginBottom: 4,
    },
    summaryValue: {
      fontSize: 16,
      fontWeight: '800',
    },
    calendarCard: {
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      padding: spacing.lg,
      marginHorizontal: spacing.xl,
      borderWidth: 1,
      borderColor: colors.border,
    },
    monthHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: spacing.md,
    },
    navButton: {
      width: 36,
      height: 36,
      borderRadius: radius.full,
      backgroundColor: colors.surfaceMedium,
      justifyContent: 'center',
      alignItems: 'center',
    },
    monthLabel: {
      color: colors.text,
      fontSize: 16,
      fontWeight: '700',
      textTransform: 'capitalize',
    },
    weekdaysRow: {
      flexDirection: 'row',
      justifyContent: 'space-around',
      marginBottom: spacing.sm,
    },
    weekday: {
      width: cellSize,
      textAlign: 'center',
      color: colors.textTertiary,
      fontSize: 11,
      fontWeight: '700',
    },
    grid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
    },
    dayCell: {
      width: cellSize,
      height: cellSize,
      justifyContent: 'center',
      alignItems: 'center',
      borderRadius: radius.sm,
      overflow: 'hidden',
    },
    heatLayer: {
      borderRadius: radius.sm,
    },
    dayCellSelected: {
      backgroundColor: colors.primary,
      borderRadius: radius.sm,
    },
    todayRing: {
      borderRadius: radius.sm,
      borderWidth: 1,
      borderColor: colors.primary,
    },
    dayNumber: {
      color: colors.text,
      fontSize: 13,
      fontWeight: '600',
    },
    incomeDot: {
      position: 'absolute',
      top: 4,
      right: 4,
      width: 5,
      height: 5,
      borderRadius: radius.full,
    },
    legendRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'flex-end',
      gap: spacing.sm,
      marginTop: spacing.md,
    },
    legendText: {
      color: colors.textTertiary,
      fontSize: 10,
      fontWeight: '600',
    },
    legendScale: {
      flexDirection: 'row',
      gap: 2,
    },
    legendCell: {
      width: 12,
      height: 12,
      borderRadius: 3,
    },
    daySection: {
      marginTop: spacing.xl,
      paddingHorizontal: spacing.xl,
    },
    daySectionTitle: {
      color: colors.text,
      fontSize: 16,
      fontWeight: '700',
      marginBottom: spacing.md,
      textTransform: 'capitalize',
    },
    txList: {
      backgroundColor: colors.surface,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.border,
      overflow: 'hidden',
    },
    txRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.lg,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.divider,
    },
    txIconBubble: {
      width: 38,
      height: 38,
      borderRadius: radius.full,
      backgroundColor: colors.surfaceMedium,
      justifyContent: 'center',
      alignItems: 'center',
    },
    txIcon: {
      fontSize: 18,
    },
    txDescription: {
      color: colors.text,
      fontSize: 14,
      fontWeight: '600',
    },
    txCategory: {
      color: colors.textTertiary,
      fontSize: 12,
      marginTop: 1,
    },
    txAmount: {
      fontSize: 14,
      fontWeight: '700',
    },
  });
}
