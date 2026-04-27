import { IconSymbol } from '@/components/ui/icon-symbol';
import { useTheme } from '@/contexts/ThemeContext';
import { forwardRef, useImperativeHandle, useMemo, useRef } from 'react';
import { StyleSheet, TouchableOpacity, View, ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

const HIDE_AFTER_INACTIVITY_MS = 2000;
const HIDE_DURATION = 280;
const SHOW_DURATION = 220;

export type ScrollAwareFabHandle = {
  /**
   * Appeler à chaque event de scroll. Le FAB s'efface visuellement (opacité + échelle)
   * et revient automatiquement après ~2s sans nouveau scroll.
   */
  notifyScroll: () => void;
};

type Props = {
  onPress: () => void;
  iconName: React.ComponentProps<typeof IconSymbol>['name'];
  accessibilityLabel: string;
  /** Position bottom du FAB (au-dessus de la tab bar). */
  bottom?: number;
  style?: ViewStyle;
};

/**
 * FAB qui se met en arrière-plan pendant le scroll (opacity + scale réduits)
 * et revient au premier plan après 2s d'inactivité. Le composant parent
 * appelle `ref.notifyScroll()` à chaque event onScroll.
 *
 * On ne masque pas complètement le bouton : il reste accessible (touchable)
 * mais visuellement effacé pour ne plus parasiter les cards qu'on lit.
 */
export const ScrollAwareFab = forwardRef<ScrollAwareFabHandle, Props>(function ScrollAwareFab(
  { onPress, iconName, accessibilityLabel, bottom = 110, style },
  ref
) {
  const { theme } = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);

  // 1 = pleinement visible, 0 = effacé en arrière-plan
  const visibility = useSharedValue(1);
  const inactivityTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useImperativeHandle(ref, () => ({
    notifyScroll() {
      visibility.value = withTiming(0, {
        duration: HIDE_DURATION,
        easing: Easing.out(Easing.cubic),
      });
      if (inactivityTimerRef.current) clearTimeout(inactivityTimerRef.current);
      inactivityTimerRef.current = setTimeout(() => {
        visibility.value = withTiming(1, {
          duration: SHOW_DURATION,
          easing: Easing.out(Easing.cubic),
        });
      }, HIDE_AFTER_INACTIVITY_MS);
    },
  }));

  const animatedStyle = useAnimatedStyle(() => {
    // visibility=0 → opacity 0.18, scale 0.85, légèrement plus bas
    // visibility=1 → opacity 1, scale 1, position normale
    const v = visibility.value;
    return {
      opacity: 0.18 + 0.82 * v,
      transform: [
        { scale: 0.85 + 0.15 * v },
        { translateY: (1 - v) * 6 },
      ],
    };
  });

  return (
    <Animated.View
      style={[styles.fab, { bottom }, animatedStyle, style]}
      pointerEvents="box-none"
    >
      <TouchableOpacity
        onPress={onPress}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        style={styles.touchable}
      >
        <View style={styles.inner}>
          <IconSymbol name={iconName} size={28} color={theme.colors.textOnPrimary} weight="bold" />
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
});

function makeStyles(theme: ReturnType<typeof useTheme>['theme']) {
  const { colors, radius, shadows, spacing } = theme;
  return StyleSheet.create({
    fab: {
      position: 'absolute',
      right: spacing.xxl,
      width: 60,
      height: 60,
    },
    touchable: {
      width: '100%',
      height: '100%',
    },
    inner: {
      width: '100%',
      height: '100%',
      borderRadius: radius.full,
      backgroundColor: colors.primary,
      justifyContent: 'center',
      alignItems: 'center',
      ...shadows.button,
    },
  });
}
