import { IconSymbol } from '@/components/ui/icon-symbol';
import { Theme, useTheme } from '@/contexts/ThemeContext';
import type { Insight, InsightSeverity } from '@/hooks/useInsights';
import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

type Props = {
  insights: Insight[];
};

function getColors(severity: InsightSeverity, theme: Theme) {
  switch (severity) {
    case 'good':
      return { accent: theme.colors.success, soft: theme.colors.successSoft };
    case 'warning':
      return { accent: theme.colors.warning, soft: theme.colors.warningSoft };
    case 'info':
    default:
      return { accent: theme.colors.primary, soft: theme.colors.primarySoft };
  }
}

export function InsightsCarousel({ insights }: Props) {
  const { theme } = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);

  if (insights.length === 0) return null;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Pour toi ce mois</Text>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {insights.map((insight) => {
          const { accent, soft } = getColors(insight.severity, theme);
          return (
            <View
              key={insight.id}
              style={[styles.card, { backgroundColor: soft, borderColor: accent }]}
            >
              <View style={[styles.iconBubble, { backgroundColor: accent }]}>
                <IconSymbol
                  name={insight.icon}
                  size={14}
                  color={theme.colors.textOnPrimary}
                  weight="bold"
                />
              </View>
              <Text style={styles.message} numberOfLines={3}>
                {insight.message}
              </Text>
              {insight.detail && (
                <Text style={[styles.detail, { color: accent }]} numberOfLines={1}>
                  {insight.detail}
                </Text>
              )}
            </View>
          );
        })}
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
    title: {
      color: colors.text,
      fontSize: 16,
      fontWeight: '700',
      paddingHorizontal: spacing.xl,
      marginBottom: spacing.md,
    },
    scrollContent: {
      paddingHorizontal: spacing.xl,
      gap: spacing.md,
    },
    card: {
      width: 220,
      borderRadius: radius.md,
      padding: spacing.lg,
      borderWidth: 1,
      gap: spacing.sm,
    },
    iconBubble: {
      width: 28,
      height: 28,
      borderRadius: radius.full,
      justifyContent: 'center',
      alignItems: 'center',
    },
    message: {
      color: colors.text,
      fontSize: 13,
      fontWeight: '600',
      lineHeight: 18,
    },
    detail: {
      fontSize: 11,
      fontWeight: '600',
    },
  });
}
