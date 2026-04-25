import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

export type ThemeMode = 'dark' | 'light';

type Spacing = {
  xs: number;
  sm: number;
  md: number;
  lg: number;
  xl: number;
  xxl: number;
  xxxl: number;
};

type Radius = {
  xs: number;
  sm: number;
  md: number;
  lg: number;
  xl: number;
  xxl: number;
  full: number;
};

type Shadow = {
  shadowColor: string;
  shadowOffset: { width: number; height: number };
  shadowOpacity: number;
  shadowRadius: number;
  elevation: number;
};

type Shadows = {
  small: Shadow;
  medium: Shadow;
  large: Shadow;
  button: Shadow;
};

export type ThemeColors = {
  primary: string;
  primaryDark: string;
  primaryLight: string;
  primarySoft: string;

  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;

  surface: string;
  surfaceMedium: string;
  surfaceStrong: string;
  surfaceSoft: string;

  border: string;
  borderStrong: string;
  borderSoft: string;

  text: string;
  textSecondary: string;
  textTertiary: string;
  textMuted: string;
  textOnPrimary: string;

  overlay: string;
  divider: string;
};

export type Theme = {
  mode: ThemeMode;
  colors: ThemeColors;
  spacing: Spacing;
  radius: Radius;
  shadows: Shadows;
  gradient: readonly [string, string, string, string];
};

const spacing: Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

const radius: Radius = {
  xs: 8,
  sm: 12,
  md: 18,
  lg: 22,
  xl: 26,
  xxl: 32,
  full: 9999,
};

const darkColors: ThemeColors = {
  primary: '#60a5fa',
  primaryDark: '#3b82f6',
  primaryLight: '#93c5fd',
  primarySoft: 'rgba(96, 165, 250, 0.15)',

  success: '#10b981',
  successSoft: 'rgba(16, 185, 129, 0.15)',
  warning: '#f59e0b',
  warningSoft: 'rgba(245, 158, 11, 0.15)',
  danger: '#ef4444',
  dangerSoft: 'rgba(239, 68, 68, 0.15)',

  surface: 'rgba(255, 255, 255, 0.08)',
  surfaceMedium: 'rgba(255, 255, 255, 0.12)',
  surfaceStrong: 'rgba(255, 255, 255, 0.16)',
  surfaceSoft: 'rgba(255, 255, 255, 0.04)',

  border: 'rgba(255, 255, 255, 0.18)',
  borderStrong: 'rgba(255, 255, 255, 0.28)',
  borderSoft: 'rgba(255, 255, 255, 0.10)',

  text: '#ffffff',
  textSecondary: '#cbd5e1',
  textTertiary: '#94a3b8',
  textMuted: '#64748b',
  textOnPrimary: '#ffffff',

  overlay: 'rgba(0, 0, 0, 0.55)',
  divider: 'rgba(255, 255, 255, 0.10)',
};

const lightColors: ThemeColors = {
  primary: '#3b82f6',
  primaryDark: '#2563eb',
  primaryLight: '#60a5fa',
  primarySoft: 'rgba(59, 130, 246, 0.12)',

  success: '#059669',
  successSoft: 'rgba(5, 150, 105, 0.12)',
  warning: '#d97706',
  warningSoft: 'rgba(217, 119, 6, 0.12)',
  danger: '#dc2626',
  dangerSoft: 'rgba(220, 38, 38, 0.12)',

  surface: 'rgba(255, 255, 255, 0.65)',
  surfaceMedium: 'rgba(255, 255, 255, 0.78)',
  surfaceStrong: 'rgba(255, 255, 255, 0.92)',
  surfaceSoft: 'rgba(255, 255, 255, 0.45)',

  border: 'rgba(15, 23, 42, 0.10)',
  borderStrong: 'rgba(15, 23, 42, 0.18)',
  borderSoft: 'rgba(15, 23, 42, 0.06)',

  text: '#0f172a',
  textSecondary: '#334155',
  textTertiary: '#64748b',
  textMuted: '#94a3b8',
  textOnPrimary: '#ffffff',

  overlay: 'rgba(15, 23, 42, 0.45)',
  divider: 'rgba(15, 23, 42, 0.08)',
};

const darkGradient: readonly [string, string, string, string] = [
  '#091420',
  '#0d2438',
  '#1a4a5c',
  '#2d6b7f',
];

const lightGradient: readonly [string, string, string, string] = [
  '#f0f9ff',
  '#e0f2fe',
  '#bae6fd',
  '#7dd3fc',
];

function buildShadows(_colors: ThemeColors): Shadows {
  // Shadows neutres (noir) plutôt que tintées : sur Android le shadowColor
  // primary créait des halos bleus visibles autour des cards.
  return {
    small: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.08,
      shadowRadius: 2,
      elevation: 1,
    },
    medium: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.12,
      shadowRadius: 6,
      elevation: 2,
    },
    large: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.18,
      shadowRadius: 12,
      elevation: 5,
    },
    button: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.18,
      shadowRadius: 6,
      elevation: 3,
    },
  };
}

function buildTheme(mode: ThemeMode): Theme {
  const colors = mode === 'dark' ? darkColors : lightColors;
  return {
    mode,
    colors,
    spacing,
    radius,
    shadows: buildShadows(colors),
    gradient: mode === 'dark' ? darkGradient : lightGradient,
  };
}

interface ThemeContextType {
  mode: ThemeMode;
  theme: Theme;
  colors: ThemeColors;
  toggleTheme: () => void;
  setTheme: (mode: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const THEME_STORAGE_KEY = '@moneyspy_theme';

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>('dark');

  useEffect(() => {
    (async () => {
      try {
        const saved = await AsyncStorage.getItem(THEME_STORAGE_KEY);
        if (saved === 'dark' || saved === 'light') {
          setMode(saved);
        }
      } catch (error) {
        console.error('Erreur lors du chargement du thème:', error);
      }
    })();
  }, []);

  const setTheme = async (newMode: ThemeMode) => {
    try {
      setMode(newMode);
      await AsyncStorage.setItem(THEME_STORAGE_KEY, newMode);
    } catch (error) {
      console.error('Erreur lors de la sauvegarde du thème:', error);
    }
  };

  const toggleTheme = () => {
    setTheme(mode === 'dark' ? 'light' : 'dark');
  };

  const theme = useMemo(() => buildTheme(mode), [mode]);

  return (
    <ThemeContext.Provider
      value={{ mode, theme, colors: theme.colors, toggleTheme, setTheme }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return context;
}
