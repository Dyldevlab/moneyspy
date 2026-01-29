import AsyncStorage from '@react-native-async-storage/async-storage';
import { ModernTheme } from '@/constants/theme';
import React, { createContext, useContext, useEffect, useState } from 'react';

export type ThemeMode = 'dark' | 'light';

interface ThemeColors {
  primary: string;
  background: string;
  backgroundMedium: string;
  backgroundStrong: string;
  text: string;
  textSecondary: string;
  border: string;
  success: string;
  warning: string;
  danger: string;
}

const darkTheme: ThemeColors = {
  primary: ModernTheme.colors.primary,
  background: ModernTheme.colors.background,
  backgroundMedium: ModernTheme.colors.backgroundMedium,
  backgroundStrong: ModernTheme.colors.backgroundStrong,
  text: ModernTheme.colors.text,
  textSecondary: ModernTheme.colors.textSecondary,
  border: ModernTheme.colors.border,
  success: ModernTheme.colors.success,
  warning: ModernTheme.colors.warning,
  danger: ModernTheme.colors.danger,
};

const lightTheme: ThemeColors = {
  primary: '#3b82f6',
  background: 'rgba(0, 0, 0, 0.03)',
  backgroundMedium: 'rgba(0, 0, 0, 0.05)',
  backgroundStrong: 'rgba(0, 0, 0, 0.08)',
  text: '#1f2937',
  textSecondary: '#6b7280',
  border: 'rgba(0, 0, 0, 0.1)',
  success: '#059669',
  warning: '#d97706',
  danger: '#dc2626',
};

interface ThemeContextType {
  mode: ThemeMode;
  colors: ThemeColors;
  toggleTheme: () => void;
  setTheme: (mode: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const THEME_STORAGE_KEY = '@moneyspy_theme';

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>('dark');

  useEffect(() => {
    loadSavedTheme();
  }, []);

  const loadSavedTheme = async () => {
    try {
      const saved = await AsyncStorage.getItem(THEME_STORAGE_KEY);
      if (saved) {
        setMode(saved as ThemeMode);
      }
    } catch (error) {
      console.error('Erreur lors du chargement du thème:', error);
    }
  };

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

  const colors = mode === 'dark' ? darkTheme : lightTheme;

  return (
    <ThemeContext.Provider value={{ mode, colors, toggleTheme, setTheme }}>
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
