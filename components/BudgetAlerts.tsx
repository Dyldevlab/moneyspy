import { IconSymbol } from '@/components/ui/icon-symbol';
import { useTheme } from '@/contexts/ThemeContext';
import { BudgetAlert } from '@/lib/supabase';
import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

interface BudgetAlertsProps {
  alerts: BudgetAlert[];
  onAlertPress?: (alert: BudgetAlert) => void;
}

export const BudgetAlerts: React.FC<BudgetAlertsProps> = ({ alerts, onAlertPress }) => {
  const { theme } = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);

  if (alerts.length === 0) return null;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Alertes budget</Text>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{alerts.length}</Text>
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {alerts.map((alert, index) => {
          const isCritical = alert.severity === 'critical';
          const accent = isCritical ? theme.colors.danger : theme.colors.warning;
          const accentSoft = isCritical ? theme.colors.dangerSoft : theme.colors.warningSoft;

          return (
            <TouchableOpacity
              key={index}
              style={[styles.alertCard, { backgroundColor: accentSoft, borderColor: accent }]}
              onPress={() => onAlertPress?.(alert)}
              activeOpacity={0.85}
            >
              <View style={styles.alertHeader}>
                <Text style={styles.alertIcon}>{alert.categoryIcon}</Text>
                <View style={[styles.severityBadge, { backgroundColor: accent }]}>
                  <IconSymbol
                    name="exclamationmark.triangle.fill"
                    size={12}
                    color={theme.colors.textOnPrimary}
                  />
                </View>
              </View>

              <Text style={styles.alertCategory} numberOfLines={1}>
                {alert.categoryName}
              </Text>

              <View style={styles.progressBackground}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${Math.min(alert.percentage, 100)}%`,
                      backgroundColor: accent,
                    },
                  ]}
                />
              </View>

              <View style={styles.bottomRow}>
                <Text style={[styles.percentageText, { color: accent }]}>
                  {alert.percentage.toFixed(0)}%
                </Text>
                <Text style={styles.alertMessage} numberOfLines={1}>
                  {alert.message}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

function makeStyles(theme: ReturnType<typeof useTheme>['theme']) {
  const { colors, spacing, radius } = theme;
  return StyleSheet.create({
    container: {
      marginBottom: spacing.lg,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: spacing.xl,
      marginBottom: spacing.md,
      gap: spacing.sm,
    },
    title: {
      color: colors.text,
      fontSize: 16,
      fontWeight: '700',
    },
    badge: {
      backgroundColor: colors.danger,
      borderRadius: radius.full,
      minWidth: 20,
      height: 20,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 6,
    },
    badgeText: {
      color: colors.textOnPrimary,
      fontSize: 11,
      fontWeight: '700',
    },
    scrollContent: {
      paddingHorizontal: spacing.xl,
      gap: spacing.md,
    },
    alertCard: {
      width: 200,
      borderRadius: radius.md,
      padding: spacing.lg,
      borderWidth: 1,
    },
    alertHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: spacing.sm,
    },
    alertIcon: {
      fontSize: 28,
    },
    severityBadge: {
      width: 24,
      height: 24,
      borderRadius: radius.full,
      justifyContent: 'center',
      alignItems: 'center',
    },
    alertCategory: {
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
    bottomRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
    },
    percentageText: {
      fontSize: 13,
      fontWeight: '700',
    },
    alertMessage: {
      flex: 1,
      color: colors.textSecondary,
      fontSize: 11,
    },
  });
}
