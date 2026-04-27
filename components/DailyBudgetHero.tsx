import { AnimatedNumber } from '@/components/AnimatedNumber';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useTheme } from '@/contexts/ThemeContext';
import { useDailyBudget } from '@/hooks/useDailyBudget';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

/**
 * Hero block "Reste à dépenser aujourd'hui" affiché en haut de la home.
 * - Si la paie n'est pas configurée : CTA vers les settings
 * - Sinon : grand chiffre du jour + countdown paie + barre de progression jour
 */
export function DailyBudgetHero() {
  const { theme } = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const budget = useDailyBudget();

  if (budget.setupNeeded) {
    return (
      <Animated.View
        entering={FadeInDown.duration(380).springify().damping(18)}
        style={[styles.card, styles.setupCard]}
      >
        <View style={styles.setupRow}>
          <View style={styles.setupIconWrap}>
            <IconSymbol name="sparkles" size={20} color={theme.colors.primary} />
          </View>
          <View style={styles.setupTextBlock}>
            <Text style={styles.setupTitle}>Active ton budget quotidien</Text>
            <Text style={styles.setupSubtitle}>
              Renseigne ton jour de paie et tes charges fixes pour voir combien tu peux
              dépenser chaque jour.
            </Text>
          </View>
        </View>
        <TouchableOpacity
          style={styles.setupButton}
          onPress={() => router.push('/budget-setup')}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel="Configurer le budget quotidien"
        >
          <Text style={styles.setupButtonText}>Configurer</Text>
          <IconSymbol name="arrow.right" size={14} color={theme.colors.textOnPrimary} weight="bold" />
        </TouchableOpacity>
      </Animated.View>
    );
  }

  const isOverBudget = budget.spentToday > budget.dailyBudget;
  const isWarn =
    !isOverBudget && budget.dailyBudget > 0 && budget.spentToday > budget.dailyBudget * 0.75;
  const valueColor = isOverBudget
    ? theme.colors.danger
    : isWarn
      ? theme.colors.warning
      : theme.colors.text;

  // Barre de progression : remplit au fur et à mesure des dépenses du jour
  const dayProgressRatio =
    budget.dailyBudget > 0
      ? Math.min(budget.spentToday / budget.dailyBudget, 1.5)
      : 0;
  const dayProgressColor = isOverBudget
    ? theme.colors.danger
    : isWarn
      ? theme.colors.warning
      : theme.colors.success;

  return (
    <Animated.View
      entering={FadeInDown.duration(380).springify().damping(18)}
      style={styles.card}
    >
      <Text style={styles.eyebrow}>Dépensé aujourd&apos;hui</Text>

      <View style={styles.valueRow}>
        <AnimatedNumber
          value={budget.spentToday}
          decimals={0}
          suffix="€"
          style={[styles.value, { color: valueColor }]}
        />
        <Text style={styles.budgetReference}>
          / {budget.dailyBudget.toFixed(0)}€
        </Text>
      </View>

      <View style={styles.dayBar}>
        <View
          style={[
            styles.dayBarFill,
            {
              width: `${Math.min(dayProgressRatio * 100, 100)}%`,
              backgroundColor: dayProgressColor,
            },
          ]}
        />
      </View>

      <View style={styles.metaRow}>
        <View style={styles.metaPill}>
          <IconSymbol name="calendar" size={11} color={theme.colors.textSecondary} />
          <Text style={styles.metaText}>
            Paie dans {budget.daysUntilPayday}{' '}
            {budget.daysUntilPayday > 1 ? 'jours' : 'jour'}
          </Text>
        </View>
        <View style={styles.metaSeparator} />
        <Text style={[styles.metaText, isOverBudget && { color: theme.colors.danger }]}>
          {isOverBudget
            ? `+${(budget.spentToday - budget.dailyBudget).toFixed(0)}€ au-delà`
            : `Reste ${Math.max(budget.dailyBudget - budget.spentToday, 0).toFixed(0)}€`}
        </Text>
      </View>

      {(budget.upcomingFixedCharges > 0 || budget.upcomingRecurringExpenses > 0) && (
        <View style={styles.chargesNote}>
          <IconSymbol name="info.circle.fill" size={11} color={theme.colors.textTertiary} />
          <Text style={styles.chargesNoteText}>
            {(
              budget.upcomingFixedCharges + budget.upcomingRecurringExpenses
            ).toFixed(0)}
            € de charges/abos prévus avant la paie
          </Text>
        </View>
      )}
    </Animated.View>
  );
}

function makeStyles(theme: ReturnType<typeof useTheme>['theme']) {
  const { colors, spacing, radius } = theme;
  return StyleSheet.create({
    card: {
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      marginHorizontal: spacing.xl,
      marginTop: 110,
      paddingTop: spacing.xl,
      paddingBottom: spacing.lg,
      paddingHorizontal: spacing.xl,
      borderWidth: 1,
      borderColor: colors.border,
    },
    setupCard: {
      gap: spacing.lg,
    },
    eyebrow: {
      color: colors.textTertiary,
      fontSize: 11,
      fontWeight: '700',
      letterSpacing: 1.2,
      textTransform: 'uppercase',
    },
    valueRow: {
      flexDirection: 'row',
      alignItems: 'baseline',
      gap: spacing.sm,
      marginTop: 6,
      marginBottom: spacing.lg,
    },
    value: {
      fontSize: 52,
      fontWeight: '800',
      letterSpacing: -1.5,
    },
    budgetReference: {
      color: colors.textTertiary,
      fontSize: 16,
      fontWeight: '600',
    },
    overBadge: {
      fontSize: 12,
      fontWeight: '700',
    },
    dayBar: {
      height: 4,
      backgroundColor: colors.divider,
      borderRadius: 2,
      overflow: 'hidden',
      marginBottom: spacing.md,
    },
    dayBarFill: {
      height: '100%',
      borderRadius: 2,
    },
    metaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: spacing.sm,
    },
    metaPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    metaText: {
      color: colors.textSecondary,
      fontSize: 12,
      fontWeight: '600',
    },
    metaSeparator: {
      width: 3,
      height: 3,
      borderRadius: 2,
      backgroundColor: colors.borderStrong,
    },
    chargesNote: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
      marginTop: spacing.md,
      paddingTop: spacing.md,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.divider,
    },
    chargesNoteText: {
      color: colors.textTertiary,
      fontSize: 11,
      fontWeight: '500',
    },
    setupRow: {
      flexDirection: 'row',
      gap: spacing.md,
      alignItems: 'flex-start',
    },
    setupIconWrap: {
      width: 36,
      height: 36,
      borderRadius: radius.full,
      backgroundColor: colors.primarySoft,
      justifyContent: 'center',
      alignItems: 'center',
    },
    setupTextBlock: {
      flex: 1,
    },
    setupTitle: {
      color: colors.text,
      fontSize: 15,
      fontWeight: '700',
      marginBottom: 4,
    },
    setupSubtitle: {
      color: colors.textSecondary,
      fontSize: 12,
      lineHeight: 17,
    },
    setupButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.sm,
      backgroundColor: colors.primary,
      borderRadius: radius.sm,
      paddingVertical: spacing.md,
    },
    setupButtonText: {
      color: colors.textOnPrimary,
      fontSize: 14,
      fontWeight: '700',
    },
  });
}
