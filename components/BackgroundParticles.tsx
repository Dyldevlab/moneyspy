import { useTheme } from '@/contexts/ThemeContext';
import { useEffect, useMemo } from 'react';
import { Dimensions, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');

type Props = {
  /** Nombre de particules. Garder bas (12-18) pour rester subtil et perf-friendly. */
  count?: number;
};

/**
 * Particules ambiantes flottantes qui dérivent lentement vers le haut puis
 * réapparaissent en bas. Volontairement très discrètes (opacité max ~0.18 dark
 * mode, ~0.10 light) pour rester pro et ne pas distraire la lecture des chiffres.
 *
 * Doit être rendu derrière le contenu (StyleSheet.absoluteFillObject + zIndex 0).
 */
export function BackgroundParticles({ count = 14 }: Props) {
  const { theme } = useTheme();

  // Génère une seule fois les configs aléatoires des particules — ainsi chaque
  // re-render du parent ne casse pas l'animation en cours.
  const particles = useMemo(
    () =>
      Array.from({ length: count }).map(() => ({
        x: Math.random() * SCREEN_W,
        startY: Math.random() * SCREEN_H,
        size: 2 + Math.random() * 3, // 2-5 px
        duration: 14000 + Math.random() * 12000, // 14-26 s
        delay: Math.random() * 8000,
        maxOpacity: 0.08 + Math.random() * 0.12, // 0.08 - 0.20
      })),
    [count]
  );

  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFillObject, styles.container]}
    >
      {particles.map((p, i) => (
        <Particle
          key={i}
          x={p.x}
          startY={p.startY}
          size={p.size}
          duration={p.duration}
          delay={p.delay}
          maxOpacity={p.maxOpacity}
          color={theme.mode === 'dark' ? '#ffffff' : '#0f172a'}
        />
      ))}
    </View>
  );
}

function Particle({
  x,
  startY,
  size,
  duration,
  delay,
  maxOpacity,
  color,
}: {
  x: number;
  startY: number;
  size: number;
  duration: number;
  delay: number;
  maxOpacity: number;
  color: string;
}) {
  // progress va de 0 à 1 puis recommence (boucle infinie). Position = interp.
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withDelay(
      delay,
      withRepeat(
        withTiming(1, { duration, easing: Easing.linear }),
        -1, // infini
        false
      )
    );
  }, [progress, duration, delay]);

  const animatedStyle = useAnimatedStyle(() => {
    const t = progress.value;
    // Dérive verticale : monte de SCREEN_H + 50 → -50, en partant de startY
    const totalRange = SCREEN_H + 100;
    const y = ((startY - t * totalRange) % totalRange + totalRange) % totalRange - 50;

    // Pulse d'opacité : sin(t * 2π) entre 0 et 1, lissé
    // Apparition douce sur les 20% premiers, max au milieu, fade à la fin
    let opacityFactor: number;
    if (t < 0.2) opacityFactor = t / 0.2;
    else if (t > 0.8) opacityFactor = (1 - t) / 0.2;
    else opacityFactor = 1;

    return {
      transform: [{ translateY: y }],
      opacity: maxOpacity * opacityFactor,
    };
  });

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          left: x,
          top: 0,
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
        },
        animatedStyle,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
  },
});
