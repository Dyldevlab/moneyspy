import { useTheme } from '@/contexts/ThemeContext';
import { Category } from '@/lib/supabase';
import React, { useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

type Props = {
  title: string;
  categories: Category[];
  selectedId: string | null;
  onSelect: (id: string) => void;
};

export function CategorySelector({ title, categories, selectedId, onSelect }: Props) {
  const { theme } = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);

  if (categories.length === 0) return null;

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.grid}>
        {categories.map(category => {
          const isSelected = selectedId === category.id;
          return (
            <TouchableOpacity
              key={category.id}
              style={[
                styles.card,
                isSelected && {
                  backgroundColor: theme.colors.primarySoft,
                  borderColor: category.color || theme.colors.primary,
                  borderWidth: 2,
                },
              ]}
              onPress={() => onSelect(category.id)}
              activeOpacity={0.85}
            >
              <Text style={styles.icon}>{category.icon}</Text>
              <Text style={styles.name} numberOfLines={1}>
                {category.title}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

function makeStyles(theme: ReturnType<typeof useTheme>['theme']) {
  const { colors, spacing, radius } = theme;
  return StyleSheet.create({
    section: {
      paddingHorizontal: spacing.xl,
      paddingVertical: spacing.lg,
    },
    sectionTitle: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.textSecondary,
      marginBottom: spacing.md,
      letterSpacing: 0.5,
      textTransform: 'uppercase',
    },
    grid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: spacing.sm,
    },
    card: {
      width: '31%',
      aspectRatio: 1,
      backgroundColor: colors.surface,
      borderRadius: radius.md,
      borderWidth: 1.5,
      borderColor: colors.border,
      justifyContent: 'center',
      alignItems: 'center',
      padding: spacing.sm,
    },
    icon: {
      fontSize: 28,
      marginBottom: 4,
    },
    name: {
      fontSize: 11,
      textAlign: 'center',
      fontWeight: '600',
      color: colors.text,
    },
  });
}
