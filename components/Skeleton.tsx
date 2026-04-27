import { useTheme } from '@/contexts/ThemeContext';
import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, DimensionValue, StyleSheet, View, ViewStyle } from 'react-native';

type Props = {
  width?: number | `${number}%`;
  height?: number;
  borderRadius?: number;
  style?: ViewStyle;
};

export function Skeleton({ width = '100%', height = 16, borderRadius, style }: Props) {
  const { theme } = useTheme();
  const opacity = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 700,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.4,
          duration: 700,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={[
        {
          width: width as DimensionValue,
          height,
          borderRadius: borderRadius ?? theme.radius.xs,
          backgroundColor: theme.colors.surfaceMedium,
          opacity,
        },
        style,
      ]}
    />
  );
}

export function CategoriesSkeleton() {
  const { theme } = useTheme();
  const styles = useMemo(() => makeListStyles(theme), [theme]);

  return (
    <View style={styles.container}>
      {[1, 2, 3, 4].map((i) => (
        <View key={i} style={styles.card}>
          <Skeleton width={48} height={48} borderRadius={theme.radius.full} />
          <View style={{ flex: 1, gap: 8 }}>
            <Skeleton width="50%" height={14} />
            <Skeleton width="100%" height={5} borderRadius={theme.radius.xs} />
            <Skeleton width="40%" height={10} />
          </View>
        </View>
      ))}
    </View>
  );
}

export function GraphsSkeleton() {
  const { theme } = useTheme();
  const styles = useMemo(() => makeGraphStyles(theme), [theme]);

  return (
    <View style={styles.container}>
      <View style={styles.balanceCard}>
        <Skeleton width={100} height={11} style={{ alignSelf: 'center' }} />
        <View style={{ height: 8 }} />
        <Skeleton width={150} height={28} borderRadius={theme.radius.xs} style={{ alignSelf: 'center' }} />
      </View>

      <View style={styles.row}>
        <Skeleton height={70} borderRadius={theme.radius.md} style={{ flex: 1 }} />
        <Skeleton height={70} borderRadius={theme.radius.md} style={{ flex: 1 }} />
      </View>

      <View style={styles.chipRow}>
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} width={80} height={32} borderRadius={theme.radius.full} />
        ))}
      </View>

      <Skeleton width={180} height={16} style={{ marginHorizontal: theme.spacing.xl, marginTop: 8 }} />
      <Skeleton
        height={220}
        borderRadius={theme.radius.lg}
        style={{ marginHorizontal: theme.spacing.xl, marginTop: 12 }}
      />
    </View>
  );
}

export function HomeSkeleton() {
  const { theme } = useTheme();
  const styles = useMemo(() => makeHomeStyles(theme), [theme]);

  return (
    <View style={styles.container}>
      <View style={styles.balanceCard}>
        <Skeleton width={60} height={12} style={{ alignSelf: 'center' }} />
        <View style={{ height: 8 }} />
        <Skeleton width={180} height={36} borderRadius={theme.radius.xs} style={{ alignSelf: 'center' }} />
        <View style={{ height: 24 }} />
        <View style={styles.row}>
          <Skeleton height={64} borderRadius={theme.radius.md} style={{ flex: 1 }} />
          <Skeleton height={64} borderRadius={theme.radius.md} style={{ flex: 1 }} />
        </View>
      </View>

      <View style={styles.chipRow}>
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} width={80} height={32} borderRadius={theme.radius.full} />
        ))}
      </View>

      <View style={styles.transactionsHeader}>
        <Skeleton width={140} height={16} />
      </View>

      <View style={styles.transactionsCard}>
        {[1, 2, 3, 4].map((i) => (
          <View key={i} style={styles.row}>
            <Skeleton width={40} height={40} borderRadius={theme.radius.full} />
            <View style={{ flex: 1, gap: 6 }}>
              <Skeleton width="70%" height={14} />
              <Skeleton width="40%" height={11} />
            </View>
            <Skeleton width={70} height={14} />
          </View>
        ))}
      </View>
    </View>
  );
}

function makeListStyles(theme: ReturnType<typeof useTheme>['theme']) {
  const { colors, spacing, radius } = theme;
  return StyleSheet.create({
    container: {
      paddingHorizontal: spacing.xl,
      paddingTop: spacing.lg,
      gap: spacing.md,
    },
    card: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.lg,
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      padding: spacing.lg,
      borderWidth: 1,
      borderColor: colors.border,
    },
  });
}

function makeGraphStyles(theme: ReturnType<typeof useTheme>['theme']) {
  const { colors, spacing, radius } = theme;
  return StyleSheet.create({
    container: {
      flex: 1,
    },
    balanceCard: {
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      paddingVertical: spacing.xl,
      marginHorizontal: spacing.xl,
      borderWidth: 1,
      borderColor: colors.border,
      marginBottom: spacing.md,
    },
    row: {
      flexDirection: 'row',
      gap: spacing.md,
      paddingHorizontal: spacing.xl,
    },
    chipRow: {
      flexDirection: 'row',
      gap: spacing.sm,
      paddingHorizontal: spacing.xl,
      marginVertical: spacing.lg,
    },
  });
}

function makeHomeStyles(theme: ReturnType<typeof useTheme>['theme']) {
  const { colors, spacing, radius } = theme;
  return StyleSheet.create({
    container: {
      flex: 1,
    },
    balanceCard: {
      backgroundColor: colors.surface,
      borderRadius: radius.xl,
      marginHorizontal: spacing.xl,
      marginTop: 100,
      padding: spacing.xxl,
      borderWidth: 1,
      borderColor: colors.border,
    },
    row: {
      flexDirection: 'row',
      gap: spacing.md,
      alignItems: 'center',
      marginVertical: spacing.sm,
    },
    chipRow: {
      flexDirection: 'row',
      gap: spacing.sm,
      paddingHorizontal: spacing.xl,
      marginVertical: spacing.xl,
    },
    transactionsHeader: {
      paddingHorizontal: spacing.xxl,
      marginBottom: spacing.md,
    },
    transactionsCard: {
      backgroundColor: colors.surface,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.border,
      marginHorizontal: spacing.xl,
      padding: spacing.lg,
      gap: spacing.md,
    },
  });
}
