import { useEffect } from 'react';
import { StyleSheet, TextInput, TextInputProps, TextStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

const AnimatedTextInput = Animated.createAnimatedComponent(TextInput);

type Props = {
  /** Valeur cible numérique. Animée depuis la précédente. */
  value: number;
  /** Durée de l'animation en ms. */
  duration?: number;
  /** Nombre de décimales affichées. */
  decimals?: number;
  /** Préfixe (ex : '+'). */
  prefix?: string;
  /** Suffixe (ex : ' €' ou '%'). */
  suffix?: string;
  /** Style appliqué au texte. */
  style?: TextStyle | TextStyle[];
};

/**
 * Formateur sûr pour les worklets : ne dépend pas de `Intl` (qui n'est pas
 * sérialisable vers le runtime UI thread). Insère un espace fine comme
 * séparateur de milliers (style fr-FR), une virgule pour les décimales.
 *
 * IMPORTANT : la directive 'worklet' permet à Reanimated d'embarquer cette
 * fonction dans le UI runtime. Elle ne capture aucune closure JS.
 */
function formatNumberWorklet(value: number, decimals: number): string {
  'worklet';
  // Garde-fou contre NaN/Infinity côté worklet
  if (!isFinite(value)) return '0';
  const negative = value < 0;
  const fixed = Math.abs(value).toFixed(decimals);
  const dotIdx = fixed.indexOf('.');
  const intStr = dotIdx >= 0 ? fixed.slice(0, dotIdx) : fixed;
  const decStr = dotIdx >= 0 ? fixed.slice(dotIdx + 1) : '';

  // Insertion d'un espace insécable fin tous les 3 chiffres depuis la droite
  let withSep = '';
  for (let i = 0; i < intStr.length; i++) {
    const fromEnd = intStr.length - i;
    if (i > 0 && fromEnd % 3 === 0) {
      withSep += ' ';
    }
    withSep += intStr.charAt(i);
  }

  const sign = negative ? '-' : '';
  return decStr.length > 0 ? sign + withSep + ',' + decStr : sign + withSep;
}

/**
 * Affiche un nombre avec une animation de count-up depuis sa valeur précédente.
 * Utilise un TextInput non éditable car Reanimated peut animer la prop `text`
 * sans déclencher de re-render — beaucoup plus performant qu'un setState.
 */
export function AnimatedNumber({
  value,
  duration = 700,
  decimals = 0,
  prefix = '',
  suffix = '',
  style,
}: Props) {
  const animated = useSharedValue(value);

  useEffect(() => {
    animated.value = withTiming(value, {
      duration,
      easing: Easing.out(Easing.cubic),
    });
  }, [value, duration, animated]);

  const animatedProps = useAnimatedProps(() => {
    const formatted = prefix + formatNumberWorklet(animated.value, decimals) + suffix;
    // `text` est une prop interne reconnue par Reanimated pour piloter le
    // contenu d'un TextInput sans re-render. Le typage public ne l'expose
    // pas, d'où le cast en bout.
    return {
      text: formatted,
      defaultValue: formatted,
    } as Partial<TextInputProps>;
  });

  // Valeur affichée au premier rendu — Reanimated met à jour ensuite via `text`
  const initial = prefix + formatNumberWorklet(value, decimals) + suffix;

  return (
    <AnimatedTextInput
      editable={false}
      style={[styles.input, style]}
      animatedProps={animatedProps}
      value={initial}
    />
  );
}

const styles = StyleSheet.create({
  input: {
    // TextInput a un padding par défaut sur Android : on l'enlève pour qu'il
    // se comporte comme un Text classique.
    padding: 0,
  },
});
