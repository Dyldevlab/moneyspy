import { useTheme } from '@/contexts/ThemeContext';
import type { Suggestion } from '@/hooks/useTransactionSuggestions';
import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

type Props = {
  suggestions: Suggestion[];
  onSelect: (s: Suggestion) => void;
};

export function SuggestionsList({ suggestions, onSelect }: Props) {
  const { theme } = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);

  if (suggestions.length === 0) return null;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Suggestions</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {suggestions.map((s) => (
          <TouchableOpacity
            key={s.id}
            style={styles.chip}
            onPress={() => onSelect(s)}
            activeOpacity={0.7}
          >
            <Text style={styles.chipIcon}>{s.category?.icon || '💰'}</Text>
            <View style={styles.chipText}>
              <Text style={styles.chipDescription} numberOfLines={1}>
                {s.description}
              </Text>
              <Text style={styles.chipMeta}>
                {s.amount.toFixed(2)}€ · {s.category?.title || '—'}
              </Text>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

function makeStyles(theme: ReturnType<typeof useTheme>['theme']) {
  const { colors, spacing, radius } = theme;
  return StyleSheet.create({
    container: {
      marginTop: spacing.sm,
    },
    title: {
      fontSize: 11,
      fontWeight: '700',
      color: colors.textTertiary,
      marginBottom: spacing.sm,
      letterSpacing: 0.5,
      textTransform: 'uppercase',
    },
    scrollContent: {
      gap: spacing.sm,
      paddingRight: spacing.md,
    },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      backgroundColor: colors.surface,
      borderRadius: radius.sm,
      paddingVertical: spacing.sm,
      paddingHorizontal: spacing.md,
      borderWidth: 1,
      borderColor: colors.border,
      maxWidth: 220,
    },
    chipIcon: {
      fontSize: 18,
    },
    chipText: {
      flex: 1,
    },
    chipDescription: {
      color: colors.text,
      fontSize: 13,
      fontWeight: '600',
    },
    chipMeta: {
      color: colors.textTertiary,
      fontSize: 11,
      marginTop: 1,
    },
  });
}
