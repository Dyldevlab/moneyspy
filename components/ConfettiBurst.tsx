import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

type Props = {
  /** Couleurs des particules. Une est piochée au hasard pour chaque particule. */
  colors?: string[];
  /** Nombre de particules. */
  count?: number;
  /** Durée totale en ms. */
  duration?: number;
  /** Diamètre de chaque particule. */
  size?: number;
  /** Distance max d'éclatement (px). */
  spread?: number;
  /** Callback appelé en fin d'animation. */
  onDone?: () => void;
};

const DEFAULT_COLORS = ['#60a5fa', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

/**
 * Burst circulaire de particules pour une célébration discrète.
 * Le composant doit être rendu au-dessus de l'UI cible (positionné en absolute).
 */
export function ConfettiBurst({
  colors = DEFAULT_COLORS,
  count = 14,
  duration = 800,
  size = 6,
  spread = 90,
  onDone,
}: Props) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withTiming(1, {
      duration,
      easing: Easing.out(Easing.cubic),
    });
    const timeout = setTimeout(() => onDone?.(), duration + 50);
    return () => clearTimeout(timeout);
  }, [progress, duration, onDone]);

  const particles = Array.from({ length: count }).map((_, i) => {
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
    const distance = spread * (0.6 + Math.random() * 0.4);
    const color = colors[i % colors.length];
    const delay = Math.random() * 80;
    return { angle, distance, color, delay };
  });

  return (
    <View pointerEvents="none" style={styles.root}>
      {particles.map((p, i) => (
        <Particle
          key={i}
          progress={progress}
          angle={p.angle}
          distance={p.distance}
          color={p.color}
          size={size}
        />
      ))}
    </View>
  );
}

function Particle({
  progress,
  angle,
  distance,
  color,
  size,
}: {
  progress: SharedValue<number>;
  angle: number;
  distance: number;
  color: string;
  size: number;
}) {
  const animatedStyle = useAnimatedStyle(() => {
    const t = progress.value;
    // ease-out quad : la particule décélère vers sa position finale
    const eased = 1 - Math.pow(1 - t, 2);
    return {
      transform: [
        { translateX: Math.cos(angle) * distance * eased },
        { translateY: Math.sin(angle) * distance * eased },
        { scale: 1 - 0.4 * t },
      ],
      opacity: 1 - t,
    };
  });

  return (
    <Animated.View
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
        },
        styles.particle,
        animatedStyle,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  particle: {
    position: 'absolute',
  },
});
