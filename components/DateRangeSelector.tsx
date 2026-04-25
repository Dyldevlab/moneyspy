import { useTheme } from '@/contexts/ThemeContext';
import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export type DateRange = '7d' | '30d' | 'month' | 'year' | 'all';

interface DateRangeSelectorProps {
  selected: DateRange;
  onSelect: (range: DateRange) => void;
}

const DATE_RANGES: { key: DateRange; label: string }[] = [
  { key: '7d', label: '7 jours' },
  { key: '30d', label: '30 jours' },
  { key: 'month', label: 'Ce mois' },
  { key: 'year', label: 'Cette année' },
  { key: 'all', label: 'Tout' },
];

export const DateRangeSelector: React.FC<DateRangeSelectorProps> = ({ selected, onSelect }) => {
  const { theme } = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);

  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {DATE_RANGES.map((range) => {
          const isSelected = selected === range.key;
          return (
            <TouchableOpacity
              key={range.key}
              style={[styles.rangeButton, isSelected && styles.rangeButtonSelected]}
              onPress={() => onSelect(range.key)}
              activeOpacity={0.7}
            >
              <Text style={[styles.rangeLabel, isSelected && styles.rangeLabelSelected]}>
                {range.label}
              </Text>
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
      marginVertical: spacing.lg,
    },
    scrollContent: {
      paddingHorizontal: spacing.xl,
      gap: spacing.sm,
    },
    rangeButton: {
      backgroundColor: colors.surface,
      borderRadius: radius.full,
      paddingVertical: 8,
      paddingHorizontal: spacing.lg,
      borderWidth: 1,
      borderColor: colors.border,
    },
    rangeButtonSelected: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    rangeLabel: {
      color: colors.textSecondary,
      fontSize: 13,
      fontWeight: '600',
    },
    rangeLabelSelected: {
      color: colors.textOnPrimary,
    },
  });
}
