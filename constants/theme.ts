/**
 * MoneySpy Modern Theme - Enhanced Glassmorphism
 *
 * Thème moderne amélioré avec glassmorphisme raffiné, couleurs vibrantes
 * et effets visuels optimisés. Le backup de l'ancien style est dans theme-backup.ts
 */

import { Platform } from 'react-native';

const tintColorLight = '#0a7ea4';
const tintColorDark = '#fff';

// Ancien système de couleurs (conservé pour compatibilité)
export const Colors = {
  light: {
    text: '#11181C',
    background: '#fff',
    tint: tintColorLight,
    icon: '#687076',
    tabIconDefault: '#687076',
    tabIconSelected: tintColorLight,
  },
  dark: {
    text: '#ECEDEE',
    background: '#151718',
    tint: tintColorDark,
    icon: '#9BA1A6',
    tabIconDefault: '#9BA1A6',
    tabIconSelected: tintColorDark,
  },
};

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});

/**
 * NOUVEAU THÈME MODERNE - Enhanced Glassmorphism
 *
 * Utilisation recommandée:
 * import { ModernTheme } from '@/constants/theme';
 * backgroundColor: ModernTheme.colors.background
 */
export const ModernTheme = {
  name: 'Enhanced Glassmorphism',

  colors: {
    // Couleurs principales (plus vibrantes)
    primary: '#60a5fa',
    primaryDark: '#3b82f6',
    primaryLight: '#93c5fd',

    // Couleurs sémantiques
    success: '#10b981',
    successLight: '#34d399',
    warning: '#f59e0b',
    warningLight: '#fbbf24',
    danger: '#ef4444',
    dangerLight: '#f87171',

    // Backgrounds glassmorphism améliorés (plus subtils)
    background: 'rgba(255, 255, 255, 0.08)',
    backgroundMedium: 'rgba(255, 255, 255, 0.12)',
    backgroundStrong: 'rgba(255, 255, 255, 0.16)',
    backgroundLight: 'rgba(255, 255, 255, 0.04)',

    // Backgrounds alternatifs
    backgroundBlue: 'rgba(59, 130, 246, 0.1)',
    backgroundGreen: 'rgba(16, 185, 129, 0.1)',
    backgroundRed: 'rgba(239, 68, 68, 0.1)',

    // Borders raffinées
    border: 'rgba(255, 255, 255, 0.18)',
    borderLight: 'rgba(255, 255, 255, 0.12)',
    borderStrong: 'rgba(255, 255, 255, 0.25)',

    // Textes avec meilleur contraste
    text: '#ffffff',
    textSecondary: '#cbd5e1',
    textTertiary: '#94a3b8',
    textMuted: '#64748b',

    // Overlay
    overlay: 'rgba(0, 0, 0, 0.5)',
    overlayLight: 'rgba(0, 0, 0, 0.3)',
  },

  gradients: {
    // Gradient de fond principal (plus sombre pour meilleur contraste)
    background: ['#0a0f1c', '#0d1b2a', '#1b263b', '#2d4059'],

    // Gradients de cards
    card: ['rgba(59, 130, 246, 0.1)', 'rgba(96, 165, 250, 0.05)'],
    cardAlt: ['rgba(16, 185, 129, 0.1)', 'rgba(52, 211, 153, 0.05)'],

    // Gradients d'accent
    accent: ['#60a5fa', '#3b82f6', '#2563eb'],
    accentGreen: ['#10b981', '#059669', '#047857'],
    accentRed: ['#ef4444', '#dc2626', '#b91c1c'],
  },

  borderRadius: {
    xs: 8,
    sm: 12,
    md: 16,
    lg: 20,
    xl: 24,
    xxl: 32,
    full: 9999,
  },

  shadows: {
    // Ombres avec glow coloré
    small: {
      shadowColor: '#60a5fa',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 4,
      elevation: 2,
    },

    medium: {
      shadowColor: '#60a5fa',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.15,
      shadowRadius: 8,
      elevation: 4,
    },

    large: {
      shadowColor: '#60a5fa',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.2,
      shadowRadius: 12,
      elevation: 8,
    },

    button: {
      shadowColor: '#3b82f6',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 8,
      elevation: 6,
    },

    // Ombres neutres
    neutral: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.2,
      shadowRadius: 6,
      elevation: 4,
    },
  },

  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 24,
    xxxl: 32,
  },

  typography: {
    title: {
      fontSize: 32,
      fontWeight: 'bold' as const,
      color: '#ffffff',
    },
    heading: {
      fontSize: 24,
      fontWeight: '600' as const,
      color: '#ffffff',
    },
    subheading: {
      fontSize: 18,
      fontWeight: '600' as const,
      color: '#ffffff',
    },
    body: {
      fontSize: 16,
      fontWeight: '400' as const,
      color: '#ffffff',
    },
    caption: {
      fontSize: 14,
      fontWeight: '400' as const,
      color: '#cbd5e1',
    },
    small: {
      fontSize: 12,
      fontWeight: '400' as const,
      color: '#94a3b8',
    },
  },

  // Composants prédéfinis (styles réutilisables)
  components: {
    glassCard: {
      backgroundColor: 'rgba(255, 255, 255, 0.08)',
      borderRadius: 24,
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.18)',
      padding: 20,
    },

    glassCardMedium: {
      backgroundColor: 'rgba(255, 255, 255, 0.12)',
      borderRadius: 20,
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.18)',
      padding: 16,
    },

    glassCardSmall: {
      backgroundColor: 'rgba(255, 255, 255, 0.08)',
      borderRadius: 16,
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.18)',
      padding: 12,
    },

    floatingButton: {
      width: 64,
      height: 64,
      borderRadius: 32,
      backgroundColor: '#60a5fa',
      justifyContent: 'center' as const,
      alignItems: 'center' as const,
      shadowColor: '#3b82f6',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 8,
      elevation: 6,
    },

    button: {
      backgroundColor: '#60a5fa',
      borderRadius: 16,
      paddingVertical: 16,
      paddingHorizontal: 24,
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
      shadowColor: '#3b82f6',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.2,
      shadowRadius: 6,
      elevation: 4,
    },

    input: {
      backgroundColor: 'rgba(255, 255, 255, 0.08)',
      borderRadius: 12,
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.18)',
      paddingVertical: 12,
      paddingHorizontal: 16,
      color: '#ffffff',
      fontSize: 16,
    },
  },
};
