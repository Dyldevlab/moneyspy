import { IconSymbol } from '@/components/ui/icon-symbol';
import { useTheme } from '@/contexts/ThemeContext';
import { startOfDay } from '@/utils/date';
import * as React from 'react';
import { Animated, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { RectButton, Swipeable } from 'react-native-gesture-handler';

interface Category {
  title: string;
  icon: string;
  color?: string;
}

export type TransactionItem = {
  id: string;
  description?: string;
  amount: number;
  transaction_date: string;
  category?: Category;
};

type Props<T extends TransactionItem = TransactionItem> = {
  items: T[];
  onTransactionPress?: (transaction: T) => void;
  onDelete?: (transaction: T) => void;
};

function formatGroupLabel(timestamp: number): string {
  const today = startOfDay(new Date());
  const yesterday = today - 86400000;
  if (timestamp === today) return "Aujourd'hui";
  if (timestamp === yesterday) return 'Hier';
  return new Date(timestamp).toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
}

function MyDataTable<T extends TransactionItem = TransactionItem>({
  items,
  onTransactionPress,
  onDelete,
}: Props<T>) {
  const { theme } = useTheme();
  const styles = React.useMemo(() => makeStyles(theme), [theme]);

  const groups = React.useMemo(() => {
    const map = new Map<number, T[]>();
    for (const item of items) {
      const ts = startOfDay(new Date(item.transaction_date));
      if (!map.has(ts)) map.set(ts, []);
      map.get(ts)!.push(item);
    }
    return Array.from(map.entries())
      .sort((a, b) => b[0] - a[0])
      .map(([ts, list]) => ({ timestamp: ts, label: formatGroupLabel(ts), items: list }));
  }, [items]);

  if (items.length === 0) return null;

  return (
    <View style={styles.container}>
      {groups.map(group => {
        const dayTotal = group.items.reduce((sum, t) => sum + t.amount, 0);
        return (
          <View key={group.timestamp} style={styles.groupContainer}>
            <View style={styles.groupHeader}>
              <Text style={styles.groupLabel}>{group.label}</Text>
              <Text
                style={[
                  styles.groupTotal,
                  { color: dayTotal >= 0 ? theme.colors.success : theme.colors.danger },
                ]}
              >
                {dayTotal >= 0 ? '+' : ''}
                {dayTotal.toFixed(2)} €
              </Text>
            </View>

            <View style={styles.card}>
              {group.items.map((item, idx) => (
                <TransactionRow
                  key={item.id}
                  item={item}
                  isLast={idx === group.items.length - 1}
                  theme={theme}
                  styles={styles}
                  onPress={() => onTransactionPress?.(item)}
                  onDelete={onDelete ? () => onDelete(item) : undefined}
                />
              ))}
            </View>
          </View>
        );
      })}
    </View>
  );
}

type RowProps = {
  item: TransactionItem;
  isLast: boolean;
  theme: ReturnType<typeof useTheme>['theme'];
  styles: ReturnType<typeof makeStyles>;
  onPress: () => void;
  onDelete?: () => void;
};

function TransactionRow({ item, isLast, theme, styles, onPress, onDelete }: RowProps) {
  const swipeableRef = React.useRef<Swipeable>(null);
  const isPositive = item.amount >= 0;
  const description = item.description?.replace(' (Récurrent)', '') || 'Sans description';
  const isRecurrent = item.description?.includes('(Récurrent)');

  const renderRightActions = (
    _progress: Animated.AnimatedInterpolation<number>,
    dragX: Animated.AnimatedInterpolation<number>
  ) => {
    return (
      <DeleteAction
        dragX={dragX}
        onPress={() => {
          swipeableRef.current?.close();
          onDelete?.();
        }}
        theme={theme}
        styles={styles}
      />
    );
  };

  const content = (
    <TouchableOpacity
      style={[styles.row, isLast && styles.rowLast]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.iconBubble}>
        <Text style={styles.categoryIcon}>{item.category?.icon || '💰'}</Text>
      </View>
      <View style={styles.middleColumn}>
        <Text style={styles.description} numberOfLines={1}>
          {description}
        </Text>
        <View style={styles.metaRow}>
          <Text style={styles.categoryName} numberOfLines={1}>
            {item.category?.title || '—'}
          </Text>
          {isRecurrent && (
            <View style={styles.recurrentBadge}>
              <Text style={styles.recurrentText}>auto</Text>
            </View>
          )}
        </View>
      </View>
      <Text
        style={[
          styles.amount,
          { color: isPositive ? theme.colors.success : theme.colors.danger },
        ]}
      >
        {isPositive ? '+' : ''}
        {item.amount.toFixed(2)} €
      </Text>
    </TouchableOpacity>
  );

  if (!onDelete) return content;

  return (
    <Swipeable
      ref={swipeableRef}
      renderRightActions={renderRightActions}
      overshootRight={false}
      friction={2}
      rightThreshold={40}
    >
      {content}
    </Swipeable>
  );
}

function DeleteAction({
  dragX,
  onPress,
  theme,
  styles,
}: {
  dragX: Animated.AnimatedInterpolation<number>;
  onPress: () => void;
  theme: ReturnType<typeof useTheme>['theme'];
  styles: ReturnType<typeof makeStyles>;
}) {
  const translateX = dragX.interpolate({
    inputRange: [-80, 0],
    outputRange: [0, 80],
    extrapolate: 'clamp',
  });

  return (
    <Animated.View style={[styles.deleteActionContainer, { transform: [{ translateX }] }]}>
      <RectButton style={styles.deleteAction} onPress={onPress}>
        <IconSymbol name="trash.fill" size={18} color={theme.colors.textOnPrimary} />
        <Text style={styles.deleteActionText}>Supprimer</Text>
      </RectButton>
    </Animated.View>
  );
}

export default MyDataTable;

function makeStyles(theme: ReturnType<typeof useTheme>['theme']) {
  const { colors, spacing, radius } = theme;
  return StyleSheet.create({
    container: {
      paddingHorizontal: spacing.xl,
    },
    groupContainer: {
      marginBottom: spacing.md,
    },
    groupHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: spacing.xs,
      marginBottom: spacing.sm,
    },
    groupLabel: {
      color: colors.textTertiary,
      fontSize: 11,
      fontWeight: '700',
      letterSpacing: 0.6,
      textTransform: 'uppercase',
    },
    groupTotal: {
      color: colors.textSecondary,
      fontSize: 12,
      fontWeight: '700',
    },
    card: {
      backgroundColor: colors.surface,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.border,
      overflow: 'hidden',
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.lg,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.divider,
      backgroundColor: colors.surface,
    },
    rowLast: {
      borderBottomWidth: 0,
    },
    iconBubble: {
      width: 40,
      height: 40,
      borderRadius: radius.full,
      backgroundColor: colors.surfaceMedium,
      justifyContent: 'center',
      alignItems: 'center',
    },
    categoryIcon: {
      fontSize: 20,
    },
    middleColumn: {
      flex: 1,
    },
    description: {
      color: colors.text,
      fontSize: 14,
      fontWeight: '600',
      marginBottom: 2,
    },
    metaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
    },
    categoryName: {
      color: colors.textTertiary,
      fontSize: 12,
    },
    recurrentBadge: {
      backgroundColor: colors.primarySoft,
      paddingHorizontal: 6,
      paddingVertical: 1,
      borderRadius: radius.xs,
    },
    recurrentText: {
      color: colors.primary,
      fontSize: 9,
      fontWeight: '700',
      textTransform: 'uppercase',
      letterSpacing: 0.4,
    },
    amount: {
      fontSize: 15,
      fontWeight: '700',
    },
    deleteActionContainer: {
      width: 80,
    },
    deleteAction: {
      flex: 1,
      backgroundColor: colors.danger,
      justifyContent: 'center',
      alignItems: 'center',
      gap: 4,
    },
    deleteActionText: {
      color: colors.textOnPrimary,
      fontSize: 11,
      fontWeight: '700',
    },
  });
}
