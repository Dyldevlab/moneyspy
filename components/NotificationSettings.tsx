import { IconSymbol } from '@/components/ui/icon-symbol';
import { useTheme } from '@/contexts/ThemeContext';
import { useToast } from '@/contexts/ToastContext';
import { haptic } from '@/lib/haptics';
import {
  cancelAllNotifications,
  getNotifsPreferences,
  requestPermissions,
  setNotifsPreferences,
} from '@/lib/notifications';
import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';

const DAYS = [
  { value: 1, label: 'Lun' },
  { value: 2, label: 'Mar' },
  { value: 3, label: 'Mer' },
  { value: 4, label: 'Jeu' },
  { value: 5, label: 'Ven' },
  { value: 6, label: 'Sam' },
  { value: 7, label: 'Dim' },
];

const HOURS = [7, 8, 9, 12, 18, 20];
const BRIEF_HOURS = [7, 8, 9, 10];

export function NotificationSettings() {
  const { theme } = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const toast = useToast();

  const [enabled, setEnabled] = useState(true);
  const [recapDay, setRecapDay] = useState(1);
  const [recapHour, setRecapHour] = useState(9);
  const [dailyBriefEnabled, setDailyBriefEnabled] = useState(true);
  const [dailyBriefHour, setDailyBriefHour] = useState(8);

  useEffect(() => {
    (async () => {
      const prefs = await getNotifsPreferences();
      setEnabled(prefs.enabled);
      setRecapDay(prefs.recapDay);
      setRecapHour(prefs.recapHour);
      setDailyBriefEnabled(prefs.dailyBriefEnabled);
      setDailyBriefHour(prefs.dailyBriefHour);
    })();
  }, []);

  const handleToggle = async (next: boolean) => {
    haptic.selection();
    setEnabled(next);
    await setNotifsPreferences({ enabled: next });
    if (next) {
      const granted = await requestPermissions();
      if (!granted) {
        toast.warning('Permission refusée. Active les notifs dans les réglages système.');
      } else {
        toast.success('Notifications activées');
      }
    } else {
      await cancelAllNotifications();
      toast.info('Notifications désactivées');
    }
  };

  const handleDay = async (day: number) => {
    haptic.selection();
    setRecapDay(day);
    await setNotifsPreferences({ recapDay: day });
  };

  const handleHour = async (hour: number) => {
    haptic.selection();
    setRecapHour(hour);
    await setNotifsPreferences({ recapHour: hour });
  };

  const handleDailyBriefToggle = async (next: boolean) => {
    haptic.selection();
    setDailyBriefEnabled(next);
    await setNotifsPreferences({ dailyBriefEnabled: next });
  };

  const handleDailyBriefHour = async (hour: number) => {
    haptic.selection();
    setDailyBriefHour(hour);
    await setNotifsPreferences({ dailyBriefHour: hour, dailyBriefMinute: 30 });
  };

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <View style={styles.rowLeft}>
          <View style={styles.iconBubble}>
            <IconSymbol name="bell.fill" size={18} color={theme.colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.rowLabel}>Notifications</Text>
            <Text style={styles.rowSubLabel}>Récap hebdo + alertes budget</Text>
          </View>
        </View>
        <Switch
          value={enabled}
          onValueChange={handleToggle}
          trackColor={{ false: theme.colors.surfaceMedium, true: theme.colors.primary }}
          thumbColor={theme.colors.textOnPrimary}
        />
      </View>

      {enabled && (
        <>
          <View style={styles.divider} />

          <View style={styles.row}>
            <View style={styles.rowLeft}>
              <View style={styles.iconBubble}>
                <IconSymbol name="sun.max.fill" size={18} color={theme.colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowLabel}>Brief du matin</Text>
                <Text style={styles.rowSubLabel}>
                  Reste à dépenser aujourd&apos;hui · paie + dépenses d&apos;hier
                </Text>
              </View>
            </View>
            <Switch
              value={dailyBriefEnabled}
              onValueChange={handleDailyBriefToggle}
              trackColor={{ false: theme.colors.surfaceMedium, true: theme.colors.primary }}
              thumbColor={theme.colors.textOnPrimary}
            />
          </View>

          {dailyBriefEnabled && (
            <View style={styles.chipsRow}>
              {BRIEF_HOURS.map((h) => {
                const active = dailyBriefHour === h;
                return (
                  <TouchableOpacity
                    key={h}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => handleDailyBriefHour(h)}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {h}h30
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          <View style={styles.divider} />

          <Text style={styles.sectionLabel}>Récap hebdomadaire</Text>

          <View style={styles.chipsRow}>
            {DAYS.map((d) => {
              const active = recapDay === d.value;
              return (
                <TouchableOpacity
                  key={d.value}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => handleDay(d.value)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {d.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.chipsRow}>
            {HOURS.map((h) => {
              const active = recapHour === h;
              return (
                <TouchableOpacity
                  key={h}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => handleHour(h)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {h}h
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </>
      )}
    </View>
  );
}

function makeStyles(theme: ReturnType<typeof useTheme>['theme']) {
  const { colors, spacing, radius } = theme;
  return StyleSheet.create({
    container: {
      backgroundColor: colors.surface,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.lg,
    },
    row: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    rowLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      flex: 1,
    },
    iconBubble: {
      width: 36,
      height: 36,
      borderRadius: radius.sm,
      backgroundColor: colors.primarySoft,
      justifyContent: 'center',
      alignItems: 'center',
    },
    rowLabel: {
      color: colors.text,
      fontSize: 15,
      fontWeight: '600',
    },
    rowSubLabel: {
      color: colors.textTertiary,
      fontSize: 12,
      marginTop: 2,
    },
    sectionLabel: {
      color: colors.textSecondary,
      fontSize: 11,
      fontWeight: '700',
      letterSpacing: 0.5,
      textTransform: 'uppercase',
      marginTop: spacing.lg,
      marginBottom: spacing.sm,
    },
    chipsRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 6,
      marginBottom: spacing.sm,
    },
    chip: {
      backgroundColor: colors.surfaceMedium,
      borderRadius: radius.full,
      paddingVertical: 6,
      paddingHorizontal: spacing.md,
      borderWidth: 1,
      borderColor: colors.border,
    },
    chipActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    chipText: {
      color: colors.textSecondary,
      fontSize: 12,
      fontWeight: '600',
    },
    chipTextActive: {
      color: colors.textOnPrimary,
    },
    divider: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: colors.divider,
      marginVertical: spacing.md,
    },
  });
}
