import { IconSymbol } from '@/components/ui/icon-symbol';
import { Theme, useTheme } from '@/contexts/ThemeContext';
import type { SavingsGoal } from '@/lib/supabase';
import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

type Props = {
  goals: SavingsGoal[];
  onGoalPress?: (goal: SavingsGoal) => void;
  onAdd?: () => void;
};

function daysUntil(dateStr: string): number {
  const target = new Date(dateStr);
  const now = new Date();
  const diff = target.getTime() - now.getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export function GoalsCarousel({ goals, onGoalPress, onAdd }: Props) {
  const { theme } = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);

  if (goals.length === 0 && !onAdd) return null;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Mes objectifs</Text>
        {onAdd && (
          <TouchableOpacity onPress={onAdd} hitSlop={8} activeOpacity={0.7}>
            <Text style={styles.addLink}>+ Nouveau</Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {goals.map((goal) => {
          const pct = Math.min(100, (goal.current_amount / goal.target_amount) * 100);
          const accent = goal.color || theme.colors.primary;
          const remaining = Math.max(0, goal.target_amount - goal.current_amount);
          const days = goal.target_date ? daysUntil(goal.target_date) : null;

          return (
            <TouchableOpacity
              key={goal.id}
              style={styles.card}
              onPress={() => onGoalPress?.(goal)}
              activeOpacity={0.85}
            >
              <View style={styles.cardHeader}>
                <Text style={styles.icon}>{goal.icon}</Text>
                <Text style={[styles.percentage, { color: accent }]}>{pct.toFixed(0)}%</Text>
              </View>

              <Text style={styles.goalTitle} numberOfLines={1}>
                {goal.title}
              </Text>

              <View style={styles.progressBackground}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${pct}%`, backgroundColor: accent },
                  ]}
                />
              </View>

              <View style={styles.amountRow}>
                <Text style={styles.amountCurrent}>
                  {goal.current_amount.toFixed(0)}€
                </Text>
                <Text style={styles.amountTarget}>/ {goal.target_amount.toFixed(0)}€</Text>
              </View>

              {goal.target_date && days !== null && (
                <Text
                  style={[
                    styles.deadline,
                    days < 0 && { color: theme.colors.danger },
                    days >= 0 && days < 30 && { color: theme.colors.warning },
                  ]}
                >
                  {days < 0
                    ? `Échéance dépassée`
                    : days === 0
                    ? `Aujourd'hui`
                    : `${days} jours · reste ${remaining.toFixed(0)}€`}
                </Text>
              )}
            </TouchableOpacity>
          );
        })}

        {onAdd && goals.length === 0 && (
          <TouchableOpacity style={styles.emptyCard} onPress={onAdd} activeOpacity={0.85}>
            <View style={[styles.iconBubble, { backgroundColor: theme.colors.primarySoft }]}>
              <IconSymbol name="plus" size={20} color={theme.colors.primary} weight="bold" />
            </View>
            <Text style={styles.emptyTitle}>Crée ton 1er objectif</Text>
            <Text style={styles.emptySubtitle}>
              Voyage, épargne, cadeau... fixe-toi un but
            </Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </View>
  );
}

function makeStyles(theme: Theme) {
  const { colors, spacing, radius } = theme;
  return StyleSheet.create({
    container: {
      marginBottom: spacing.lg,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: spacing.xl,
      marginBottom: spacing.md,
    },
    title: {
      color: colors.text,
      fontSize: 16,
      fontWeight: '700',
    },
    addLink: {
      color: colors.primary,
      fontSize: 13,
      fontWeight: '700',
    },
    scrollContent: {
      paddingHorizontal: spacing.xl,
      gap: spacing.md,
    },
    card: {
      width: 220,
      backgroundColor: colors.surface,
      borderRadius: radius.md,
      padding: spacing.lg,
      borderWidth: 1,
      borderColor: colors.border,
    },
    cardHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: spacing.sm,
    },
    icon: {
      fontSize: 26,
    },
    percentage: {
      fontSize: 14,
      fontWeight: '800',
    },
    goalTitle: {
      color: colors.text,
      fontSize: 14,
      fontWeight: '700',
      marginBottom: spacing.sm,
    },
    progressBackground: {
      width: '100%',
      height: 6,
      backgroundColor: colors.divider,
      borderRadius: radius.xs,
      overflow: 'hidden',
      marginBottom: spacing.sm,
    },
    progressFill: {
      height: '100%',
      borderRadius: radius.xs,
    },
    amountRow: {
      flexDirection: 'row',
      alignItems: 'baseline',
      gap: 4,
    },
    amountCurrent: {
      color: colors.text,
      fontSize: 16,
      fontWeight: '800',
    },
    amountTarget: {
      color: colors.textTertiary,
      fontSize: 12,
      fontWeight: '600',
    },
    deadline: {
      color: colors.textTertiary,
      fontSize: 11,
      fontWeight: '600',
      marginTop: 4,
    },
    emptyCard: {
      width: 220,
      backgroundColor: colors.surface,
      borderRadius: radius.md,
      padding: spacing.lg,
      borderWidth: 1,
      borderColor: colors.border,
      borderStyle: 'dashed',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.sm,
    },
    iconBubble: {
      width: 44,
      height: 44,
      borderRadius: radius.full,
      justifyContent: 'center',
      alignItems: 'center',
    },
    emptyTitle: {
      color: colors.text,
      fontSize: 13,
      fontWeight: '700',
      textAlign: 'center',
    },
    emptySubtitle: {
      color: colors.textTertiary,
      fontSize: 11,
      textAlign: 'center',
    },
  });
}
