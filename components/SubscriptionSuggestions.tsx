import { IconSymbol } from '@/components/ui/icon-symbol';
import { useTheme } from '@/contexts/ThemeContext';
import { useToast } from '@/contexts/ToastContext';
import { useCategories } from '@/hooks/useCategories';
import { useRecurringTransactions } from '@/hooks/useRecurringTransactions';
import { useSubscriptionDetector } from '@/hooks/useSubscriptionDetector';
import { getErrorMessage } from '@/lib/errors';
import { haptic } from '@/lib/haptics';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

/**
 * Bandeau qui suggère de transformer des dépenses récurrentes détectées en
 * vraies "transactions récurrentes" Supabase. S'affiche sur la home si au
 * moins un candidat est trouvé. Le user peut accepter ou ignorer chaque
 * suggestion (ignore = local seulement, peut revenir au refresh).
 */
export function SubscriptionSuggestions() {
  const { theme } = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const toast = useToast();
  const { candidates } = useSubscriptionDetector();
  const { categories } = useCategories();
  const { addRecurringTransaction } = useRecurringTransactions();
  const [dismissedKeys, setDismissedKeys] = useState<Set<string>>(new Set());

  const visible = candidates.filter((c) => !dismissedKeys.has(c.key));

  if (visible.length === 0) return null;

  const handleAccept = async (candidate: (typeof candidates)[number]) => {
    const category = categories.find((c) => c.id === candidate.categoryId);
    if (!category) {
      toast.error('Catégorie introuvable');
      return;
    }
    try {
      // next_date = prochaine occurrence du jour avg
      const today = new Date();
      const nextDate = new Date(today.getFullYear(), today.getMonth(), candidate.avgDayOfMonth);
      if (nextDate <= today) {
        nextDate.setMonth(nextDate.getMonth() + 1);
      }
      await addRecurringTransaction({
        category_id: candidate.categoryId,
        amount: candidate.avgAmount,
        description: candidate.displayName,
        frequency: 'monthly',
        start_date: nextDate.toISOString(),
        next_date: nextDate.toISOString(),
        is_active: true,
      });
      haptic.success();
      toast.success('Abonnement ajouté');
      setDismissedKeys((prev) => new Set([...prev, candidate.key]));
    } catch (err) {
      haptic.error();
      toast.error(getErrorMessage(err));
    }
  };

  const handleDismiss = (key: string) => {
    haptic.selection();
    setDismissedKeys((prev) => new Set([...prev, key]));
  };

  return (
    <Animated.View
      entering={FadeInDown.duration(360).springify().damping(20)}
      style={styles.container}
    >
      <View style={styles.headerRow}>
        <IconSymbol name="sparkles" size={14} color={theme.colors.primary} />
        <Text style={styles.headerText}>Abonnements détectés</Text>
        <Text style={styles.headerCount}>{visible.length}</Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.cardsRow}
      >
        {visible.map((candidate) => (
          <View key={candidate.key} style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle} numberOfLines={1}>
                {candidate.displayName}
              </Text>
              <TouchableOpacity
                onPress={() => handleDismiss(candidate.key)}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Ignorer la suggestion"
              >
                <IconSymbol name="xmark" size={11} color={theme.colors.textTertiary} />
              </TouchableOpacity>
            </View>

            <Text style={styles.cardAmount}>
              {Math.abs(candidate.avgAmount).toFixed(2)}€
              <Text style={styles.cardPeriod}> /mois</Text>
            </Text>

            <Text style={styles.cardMeta}>
              {candidate.occurrences} fois · jour {candidate.avgDayOfMonth}
            </Text>

            <TouchableOpacity
              style={styles.acceptButton}
              onPress={() => handleAccept(candidate)}
              activeOpacity={0.85}
            >
              <Text style={styles.acceptText}>Convertir en abonnement</Text>
            </TouchableOpacity>
          </View>
        ))}
      </ScrollView>
    </Animated.View>
  );
}

function makeStyles(theme: ReturnType<typeof useTheme>['theme']) {
  const { colors, spacing, radius } = theme;
  return StyleSheet.create({
    container: {
      marginTop: spacing.lg,
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
      paddingHorizontal: spacing.xl,
      marginBottom: spacing.sm,
    },
    headerText: {
      color: colors.text,
      fontSize: 12,
      fontWeight: '700',
      letterSpacing: 0.5,
      textTransform: 'uppercase',
    },
    headerCount: {
      color: colors.primary,
      fontSize: 11,
      fontWeight: '700',
      backgroundColor: colors.primarySoft,
      paddingHorizontal: 6,
      borderRadius: radius.xs,
    },
    cardsRow: {
      paddingHorizontal: spacing.xl,
      gap: spacing.md,
    },
    card: {
      width: 220,
      backgroundColor: colors.surface,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.lg,
      gap: spacing.xs,
    },
    cardHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: spacing.sm,
      marginBottom: 4,
    },
    cardTitle: {
      flex: 1,
      color: colors.text,
      fontSize: 13,
      fontWeight: '600',
    },
    cardAmount: {
      color: colors.text,
      fontSize: 22,
      fontWeight: '800',
      letterSpacing: -0.5,
    },
    cardPeriod: {
      color: colors.textTertiary,
      fontSize: 11,
      fontWeight: '500',
    },
    cardMeta: {
      color: colors.textTertiary,
      fontSize: 11,
      fontWeight: '500',
    },
    acceptButton: {
      backgroundColor: colors.primary,
      borderRadius: radius.sm,
      paddingVertical: 8,
      alignItems: 'center',
      marginTop: spacing.sm,
    },
    acceptText: {
      color: colors.textOnPrimary,
      fontSize: 12,
      fontWeight: '700',
    },
  });
}
