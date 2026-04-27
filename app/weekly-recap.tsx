import { AnimatedNumber } from '@/components/AnimatedNumber';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useTheme } from '@/contexts/ThemeContext';
import { useWeeklyRecap } from '@/hooks/useWeeklyRecap';
import { router } from 'expo-router';
import { useMemo } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

export default function WeeklyRecapScreen() {
  const { theme } = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const recap = useWeeklyRecap();

  const formatRange = () => {
    const startStr = recap.weekStart.toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'short',
    });
    const endStr = recap.weekEnd.toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'short',
    });
    return `${startStr} – ${endStr}`;
  };

  const changeText =
    recap.changePct === null
      ? 'Première semaine de tracking'
      : recap.changePct < 0
        ? `${Math.abs(recap.changePct).toFixed(0)}% de moins que la semaine précédente`
        : `${recap.changePct.toFixed(0)}% de plus que la semaine précédente`;
  const changePositive = recap.changePct !== null && recap.changePct < 0;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="Retour"
        >
          <IconSymbol name="chevron.left" size={20} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Récap de la semaine</Text>
        <View style={styles.backButtonPlaceholder} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Animated.View
          entering={FadeInDown.duration(380).springify().damping(18)}
          style={styles.heroBlock}
        >
          <Text style={styles.eyebrow}>{formatRange()}</Text>
          <View style={styles.heroValueRow}>
            <Text style={styles.heroPrefix}>-</Text>
            <AnimatedNumber
              value={recap.totalSpent}
              decimals={0}
              suffix="€"
              style={styles.heroValue}
            />
          </View>
          <Text
            style={[
              styles.heroChange,
              {
                color:
                  recap.changePct === null
                    ? theme.colors.textTertiary
                    : changePositive
                      ? theme.colors.success
                      : theme.colors.danger,
              },
            ]}
          >
            {changeText}
          </Text>
        </Animated.View>

        <Animated.View
          entering={FadeInDown.duration(360).delay(80).springify().damping(20)}
          style={styles.statsGrid}
        >
          <StatCell
            label="Net"
            value={`${recap.net >= 0 ? '+' : ''}${recap.net.toFixed(0)}€`}
            accent={recap.net >= 0 ? theme.colors.success : theme.colors.danger}
            theme={theme}
          />
          <StatCell
            label="Revenus"
            value={`+${recap.totalIncome.toFixed(0)}€`}
            accent={theme.colors.success}
            theme={theme}
          />
          <StatCell
            label="Transactions"
            value={String(recap.transactionCount)}
            theme={theme}
          />
          <StatCell
            label="Moyenne/jour"
            value={`${(recap.totalSpent / 7).toFixed(0)}€`}
            theme={theme}
          />
        </Animated.View>

        {recap.topCategories.length > 0 && (
          <Animated.View
            entering={FadeInDown.duration(360).delay(160).springify().damping(20)}
            style={styles.section}
          >
            <Text style={styles.sectionTitle}>Top catégories</Text>
            <View style={styles.listCard}>
              {recap.topCategories.map((cat, i) => {
                const share =
                  recap.totalSpent > 0 ? (cat.amount / recap.totalSpent) * 100 : 0;
                return (
                  <View
                    key={cat.categoryId}
                    style={[
                      styles.listRow,
                      i === recap.topCategories.length - 1 && styles.listRowLast,
                    ]}
                  >
                    <Text style={styles.listRank}>#{i + 1}</Text>
                    <Text style={styles.listEmoji}>{cat.icon}</Text>
                    <Text style={styles.listName} numberOfLines={1}>
                      {cat.name}
                    </Text>
                    <Text style={styles.listAmount}>{cat.amount.toFixed(0)}€</Text>
                    <Text style={styles.listShare}>{share.toFixed(0)}%</Text>
                  </View>
                );
              })}
            </View>
          </Animated.View>
        )}

        {recap.topTransactions.length > 0 && (
          <Animated.View
            entering={FadeInDown.duration(360).delay(240).springify().damping(20)}
            style={styles.section}
          >
            <Text style={styles.sectionTitle}>Plus grosses dépenses</Text>
            <View style={styles.listCard}>
              {recap.topTransactions.map((tx, i) => (
                <View
                  key={tx.id}
                  style={[
                    styles.listRow,
                    i === recap.topTransactions.length - 1 && styles.listRowLast,
                  ]}
                >
                  <Text style={styles.listEmoji}>{tx.icon}</Text>
                  <Text style={styles.listName} numberOfLines={1}>
                    {tx.description}
                  </Text>
                  <Text style={styles.listAmount}>{Math.abs(tx.amount).toFixed(0)}€</Text>
                </View>
              ))}
            </View>
          </Animated.View>
        )}

        {recap.transactionCount === 0 && !recap.loading && (
          <Animated.View
            entering={FadeInDown.duration(360).springify().damping(20)}
            style={styles.emptyBlock}
          >
            <Text style={styles.emptyTitle}>Aucune transaction cette semaine</Text>
            <Text style={styles.emptySubtitle}>
              Reviens dimanche soir pour voir ton récap.
            </Text>
          </Animated.View>
        )}
      </ScrollView>
    </View>
  );
}

function StatCell({
  label,
  value,
  accent,
  theme,
}: {
  label: string;
  value: string;
  accent?: string;
  theme: ReturnType<typeof useTheme>['theme'];
}) {
  const styles = makeStyles(theme);
  return (
    <View style={styles.statCell}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text
        style={[styles.statValue, accent ? { color: accent } : null]}
        numberOfLines={1}
      >
        {value}
      </Text>
    </View>
  );
}

function makeStyles(theme: ReturnType<typeof useTheme>['theme']) {
  const { colors, spacing, radius } = theme;
  return StyleSheet.create({
    container: {
      flex: 1,
    },
    header: {
      paddingTop: 60,
      paddingHorizontal: spacing.xl,
      paddingBottom: spacing.lg,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    backButton: {
      width: 36,
      height: 36,
      borderRadius: radius.full,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      justifyContent: 'center',
      alignItems: 'center',
    },
    backButtonPlaceholder: {
      width: 36,
    },
    headerTitle: {
      color: colors.text,
      fontSize: 17,
      fontWeight: '700',
    },
    content: {
      paddingHorizontal: spacing.xl,
      paddingBottom: 80,
    },
    heroBlock: {
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      padding: spacing.xl,
      borderWidth: 1,
      borderColor: colors.border,
      marginBottom: spacing.lg,
    },
    eyebrow: {
      color: colors.textTertiary,
      fontSize: 11,
      fontWeight: '700',
      letterSpacing: 1.2,
      textTransform: 'uppercase',
    },
    heroValueRow: {
      flexDirection: 'row',
      alignItems: 'baseline',
      marginTop: 6,
      gap: 2,
    },
    heroPrefix: {
      color: colors.text,
      fontSize: 36,
      fontWeight: '800',
    },
    heroValue: {
      fontSize: 52,
      fontWeight: '800',
      letterSpacing: -1.5,
      color: colors.text,
    },
    heroChange: {
      fontSize: 13,
      fontWeight: '600',
      marginTop: spacing.sm,
    },
    statsGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: spacing.sm,
      marginBottom: spacing.xl,
    },
    statCell: {
      flexBasis: '48%',
      flexGrow: 1,
      backgroundColor: colors.surfaceSoft,
      borderRadius: radius.sm,
      borderWidth: 1,
      borderColor: colors.borderSoft,
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.md,
    },
    statLabel: {
      color: colors.textTertiary,
      fontSize: 10,
      fontWeight: '700',
      letterSpacing: 0.8,
      textTransform: 'uppercase',
      marginBottom: 4,
    },
    statValue: {
      color: colors.text,
      fontSize: 18,
      fontWeight: '700',
    },
    section: {
      marginBottom: spacing.xl,
    },
    sectionTitle: {
      color: colors.text,
      fontSize: 14,
      fontWeight: '700',
      textTransform: 'uppercase',
      letterSpacing: 0.5,
      marginBottom: spacing.md,
    },
    listCard: {
      backgroundColor: colors.surface,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: spacing.lg,
    },
    listRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      paddingVertical: spacing.md,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.divider,
    },
    listRowLast: {
      borderBottomWidth: 0,
    },
    listRank: {
      color: colors.textTertiary,
      fontSize: 12,
      fontWeight: '700',
      minWidth: 22,
    },
    listEmoji: {
      fontSize: 16,
      opacity: 0.85,
    },
    listName: {
      flex: 1,
      color: colors.text,
      fontSize: 14,
      fontWeight: '600',
    },
    listAmount: {
      color: colors.text,
      fontSize: 14,
      fontWeight: '700',
    },
    listShare: {
      color: colors.textTertiary,
      fontSize: 11,
      fontWeight: '600',
      minWidth: 38,
      textAlign: 'right',
    },
    emptyBlock: {
      alignItems: 'center',
      paddingVertical: spacing.xxxl * 2,
    },
    emptyTitle: {
      color: colors.text,
      fontSize: 16,
      fontWeight: '700',
      marginBottom: spacing.sm,
    },
    emptySubtitle: {
      color: colors.textSecondary,
      fontSize: 13,
      textAlign: 'center',
    },
  });
}
