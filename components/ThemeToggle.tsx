import { IconSymbol } from '@/components/ui/icon-symbol';
import { useTheme } from '@/contexts/ThemeContext';
import { haptic } from '@/lib/haptics';
import React, { useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';

export function ThemeToggle() {
  const { theme, mode, toggleTheme } = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);

  const handlePress = () => {
    haptic.selection();
    toggleTheme();
  };

  return (
    <TouchableOpacity style={styles.button} onPress={handlePress} activeOpacity={0.7}>
      <IconSymbol
        name={mode === 'dark' ? 'moon.fill' : 'sun.max.fill'}
        size={14}
        color={theme.colors.primary}
      />
      <Text style={styles.text}>{mode === 'dark' ? 'Sombre' : 'Clair'}</Text>
    </TouchableOpacity>
  );
}

function makeStyles(theme: ReturnType<typeof useTheme>['theme']) {
  const { colors, spacing, radius } = theme;
  return StyleSheet.create({
    button: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.primarySoft,
      borderRadius: radius.full,
      paddingVertical: 6,
      paddingHorizontal: spacing.md,
      gap: 6,
    },
    text: {
      color: colors.primary,
      fontSize: 13,
      fontWeight: '600',
    },
  });
}
