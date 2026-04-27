import { BackgroundParticles } from '@/components/BackgroundParticles';
import { useTheme } from '@/contexts/ThemeContext';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View, ViewStyle } from 'react-native';

type Props = {
  children: React.ReactNode;
  style?: ViewStyle;
  withGradient?: boolean;
};

/**
 * Conteneur racine qui pose le gradient global et anime la transition
 * dark/light avec un cross-fade quand le mode change.
 */
export function Screen({ children, style, withGradient = true }: Props) {
  const { theme } = useTheme();
  const fade = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Animation cross-fade : on fade out légèrement, le gradient change,
    // on fade in. Donne une sensation douce à l'œil.
    fade.setValue(0.7);
    Animated.timing(fade, {
      toValue: 1,
      duration: 280,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [theme.mode, fade]);

  if (!withGradient) {
    return (
      <View style={[styles.flex, { backgroundColor: theme.gradient[0] }, style]}>
        {children}
      </View>
    );
  }

  return (
    <View style={[styles.flex, style]}>
      <Animated.View style={[StyleSheet.absoluteFillObject, { opacity: fade }]}>
        <LinearGradient colors={theme.gradient} style={StyleSheet.absoluteFillObject} />
      </Animated.View>
      <BackgroundParticles />
      <View style={styles.flex}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
});
