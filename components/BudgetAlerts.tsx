import { BudgetAlert } from '@/hooks/useStatistics';
import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

interface BudgetAlertsProps {
  alerts: BudgetAlert[];
  onAlertPress?: (alert: BudgetAlert) => void;
}

export const BudgetAlerts: React.FC<BudgetAlertsProps> = ({ alerts, onAlertPress }) => {
  if (alerts.length === 0) return null;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>🔔 Alertes Budget</Text>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{alerts.length}</Text>
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {alerts.map((alert, index) => (
          <TouchableOpacity
            key={index}
            style={[
              styles.alertCard,
              alert.severity === 'critical' ? styles.alertCritical : styles.alertWarning,
            ]}
            onPress={() => onAlertPress?.(alert)}
            activeOpacity={0.7}
          >
            <View style={styles.alertHeader}>
              <Text style={styles.alertIcon}>{alert.categoryIcon}</Text>
              <View
                style={[
                  styles.severityBadge,
                  alert.severity === 'critical' ? styles.criticalBadge : styles.warningBadge,
                ]}
              >
                <Text style={styles.severityText}>
                  {alert.severity === 'critical' ? '🚨' : '⚠️'}
                </Text>
              </View>
            </View>

            <Text style={styles.alertCategory} numberOfLines={1}>
              {alert.categoryName}
            </Text>

            <View style={styles.progressContainer}>
              <View style={styles.progressBackground}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${Math.min(alert.percentage, 100)}%`,
                      backgroundColor: alert.severity === 'critical' ? '#ef4444' : '#f59e0b',
                    },
                  ]}
                />
              </View>
              <Text
                style={[
                  styles.percentageText,
                  alert.severity === 'critical' ? styles.criticalText : styles.warningText,
                ]}
              >
                {alert.percentage.toFixed(0)}%
              </Text>
            </View>

            <Text style={styles.alertMessage} numberOfLines={2}>
              {alert.message}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 12,
    gap: 10,
  },
  title: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  badge: {
    backgroundColor: '#ef4444',
    borderRadius: 12,
    minWidth: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  badgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  scrollContent: {
    paddingHorizontal: 20,
    gap: 12,
  },
  alertCard: {
    width: 200,
    borderRadius: 16,
    padding: 16,
    borderWidth: 2,
  },
  alertWarning: {
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
    borderColor: '#f59e0b',
  },
  alertCritical: {
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderColor: '#ef4444',
  },
  alertHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  alertIcon: {
    fontSize: 32,
  },
  severityBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  warningBadge: {
    backgroundColor: 'rgba(245, 158, 11, 0.2)',
  },
  criticalBadge: {
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
  },
  severityText: {
    fontSize: 16,
  },
  alertCategory: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  progressContainer: {
    marginBottom: 8,
  },
  progressBackground: {
    width: '100%',
    height: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 6,
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  percentageText: {
    fontSize: 14,
    fontWeight: '700',
  },
  warningText: {
    color: '#f59e0b',
  },
  criticalText: {
    color: '#ef4444',
  },
  alertMessage: {
    color: '#cbd5e1',
    fontSize: 12,
    lineHeight: 16,
  },
});
