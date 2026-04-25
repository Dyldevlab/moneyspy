import { useTheme } from '@/contexts/ThemeContext';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';

type Props = {
  children: React.ReactNode;
  style?: ViewStyle;
  withGradient?: boolean;
};

export function Screen({ children, style, withGradient = true }: Props) {
  const { theme } = useTheme();

  if (!withGradient) {
    return (
      <View style={[styles.flex, { backgroundColor: theme.gradient[0] }, style]}>
        {children}
      </View>
    );
  }

  return (
    <LinearGradient colors={theme.gradient} style={[styles.flex, style]}>
      {children}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
});
