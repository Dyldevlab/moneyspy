import { useTheme } from '@/contexts/ThemeContext';
import { RecurringFrequency } from '@/lib/supabase';
import React, { useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

type Props = {
  value: RecurringFrequency;
  onChange: (value: RecurringFrequency) => void;
};

const FREQUENCIES: { key: RecurringFrequency; label: string }[] = [
  { key: 'daily', label: 'Quotidien' },
  { key: 'weekly', label: 'Hebdomadaire' },
  { key: 'monthly', label: 'Mensuel' },
  { key: 'yearly', label: 'Annuel' },
];

export function FrequencySelector({ value, onChange }: Props) {
  const { theme } = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);

  return (
    <View style={styles.grid}>
      {FREQUENCIES.map(freq => {
        const isSelected = value === freq.key;
        return (
          <TouchableOpacity
            key={freq.key}
            style={[styles.card, isSelected && styles.cardSelected]}
            onPress={() => onChange(freq.key)}
            activeOpacity={0.8}
          >
            <Text style={[styles.label, isSelected && styles.labelSelected]}>{freq.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

function makeStyles(theme: ReturnType<typeof useTheme>['theme']) {
  const { colors, spacing, radius } = theme;
  return StyleSheet.create({
    grid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: spacing.sm,
    },
    card: {
      flex: 1,
      minWidth: '45%',
      backgroundColor: colors.surface,
      borderRadius: radius.sm,
      borderWidth: 1.5,
      borderColor: colors.border,
      paddingVertical: spacing.md,
      alignItems: 'center',
    },
    cardSelected: {
      backgroundColor: colors.primarySoft,
      borderColor: colors.primary,
    },
    label: {
      color: colors.textSecondary,
      fontSize: 13,
      fontWeight: '600',
    },
    labelSelected: {
      color: colors.primary,
    },
  });
}
