import { IconSymbol } from '@/components/ui/icon-symbol';
import { useTheme } from '@/contexts/ThemeContext';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

type Props = {
  pct: number | null;
  /** Si true, une variation positive est "bonne" (vert). Pour les dépenses, on inverse. */
  positiveIsGood?: boolean;
};

export function ChangeIndicator({ pct, positiveIsGood = true }: Props) {
  const { theme } = useTheme();
  const styles = makeStyles(theme);

  if (pct === null || !isFinite(pct)) {
    return null;
  }

  const isUp = pct >= 0;
  const isGood = positiveIsGood ? isUp : !isUp;
  const color = isGood ? theme.colors.success : theme.colors.danger;
  const sign = isUp ? '+' : '';

  return (
    <View style={styles.row}>
      <IconSymbol
        name={isUp ? 'arrow.up.right' : 'arrow.down.right'}
        size={10}
        color={color}
        weight="bold"
      />
      <Text style={[styles.text, { color }]}>
        {sign}
        {pct.toFixed(0)}% vs mois dernier
      </Text>
    </View>
  );
}

function makeStyles(theme: ReturnType<typeof useTheme>['theme']) {
  return StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 3,
      marginTop: theme.spacing.xs,
    },
    text: {
      fontSize: 10,
      fontWeight: '600',
    },
  });
}
