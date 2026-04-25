import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View, Platform } from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';

export default function TabBarBackground() {
  const { mode } = useTheme();

  // Gradient colors based on theme
  const gradientColors: readonly [string, string, string] = mode === 'dark'
    ? ['rgba(26, 74, 92, 0.95)', 'rgba(13, 36, 56, 0.9)', 'rgba(9, 20, 32, 0.85)']
    : ['rgba(186, 230, 253, 0.9)', 'rgba(224, 242, 254, 0.85)', 'rgba(240, 249, 255, 0.8)'];

  return (
    <View style={styles.container}>
      {Platform.OS === 'ios' ? (
        // iOS: Use native blur effect
        <>
          <BlurView
            intensity={80}
            tint={mode === 'dark' ? 'dark' : 'light'}
            style={StyleSheet.absoluteFillObject}
          />
          <LinearGradient
            colors={gradientColors}
            style={StyleSheet.absoluteFillObject}
          />
        </>
      ) : (
        // Android/Web: Use gradient with transparency
        <LinearGradient
          colors={gradientColors}
          style={StyleSheet.absoluteFillObject}
        />
      )}

      {/* Top border highlight */}
      <View style={[
        styles.topBorder,
        { backgroundColor: mode === 'dark' ? 'rgba(96, 165, 250, 0.2)' : 'rgba(59, 130, 246, 0.3)' }
      ]} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  topBorder: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
  },
});