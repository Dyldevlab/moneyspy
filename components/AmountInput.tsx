import { useTheme } from '@/contexts/ThemeContext';
import React, { useMemo } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

type Props = {
  value: string;
  onChangeText: (value: string) => void;
  currencySymbol?: string;
};

export function AmountInput({ value, onChangeText, currencySymbol = '€' }: Props) {
  const { theme } = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);

  return (
    <View style={styles.container}>
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        keyboardType="decimal-pad"
        placeholder="0.00"
        placeholderTextColor={theme.colors.textMuted}
      />
      <Text style={styles.currency}>{currencySymbol}</Text>
    </View>
  );
}

function makeStyles(theme: ReturnType<typeof useTheme>['theme']) {
  const { colors } = theme;
  return StyleSheet.create({
    container: {
      flexDirection: 'row',
      alignItems: 'baseline',
      gap: 8,
    },
    input: {
      flex: 1,
      fontSize: 48,
      fontWeight: '800',
      color: colors.text,
      padding: 0,
      letterSpacing: -1,
    },
    currency: {
      fontSize: 28,
      fontWeight: '700',
      color: colors.textTertiary,
    },
  });
}
