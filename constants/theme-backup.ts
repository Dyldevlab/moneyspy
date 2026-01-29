/**
 * BACKUP DU STYLE ORIGINAL - Glassmorphism Bleu
 *
 * Ce fichier contient le style original de l'application MoneySpy
 * avec son thème glassmorphisme bleu. Conservé en backup au cas où
 * le nouveau style ne conviendrait pas.
 *
 * Date de sauvegarde: 29 Janvier 2026
 */

export const GlassmorphismTheme = {
  name: 'Glassmorphism Bleu (Original)',

  colors: {
    // Couleurs principales
    primary: '#3b82f6',
    primaryLight: '#60a5fa',

    // Backgrounds glassmorphism
    background: 'rgba(255, 255, 255, 0.1)',
    backgroundMedium: 'rgba(255, 255, 255, 0.15)',
    backgroundLight: 'rgba(255, 255, 255, 0.05)',

    // Borders
    border: 'rgba(255, 255, 255, 0.2)',

    // Textes
    text: '#fff',
    textSecondary: '#a0c4d4',

    // États
    success: '#10b981',
    warning: '#f59e0b',
    danger: '#ef4444',
  },

  gradients: {
    // Gradient de fond principal
    background: ['#091420', '#0d2438', '#1a4a5c', '#2d6b7f'],

    // Gradients alternatifs
    card: ['#4c669f', '#3b5998', '#192f6a'],
  },

  borderRadius: {
    small: 8,
    medium: 12,
    large: 15,
    xlarge: 16,
    xxlarge: 20,
  },

  shadows: {
    // Ombres par défaut
    default: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 4,
      elevation: 8,
    },

    button: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.4,
      shadowRadius: 8,
      elevation: 12,
    },
  },

  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 24,
  },

  // Styles réutilisables
  styles: {
    glassCard: {
      backgroundColor: 'rgba(255, 255, 255, 0.1)',
      borderRadius: 20,
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.2)',
    },

    glassCardMedium: {
      backgroundColor: 'rgba(255, 255, 255, 0.15)',
      borderRadius: 15,
      padding: 15,
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.2)',
    },

    floatingButton: {
      width: 60,
      height: 60,
      borderRadius: 30,
      backgroundColor: '#3b82f6',
      justifyContent: 'center',
      alignItems: 'center',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 4,
      elevation: 8,
    },
  },
};

/**
 * Pour restaurer ce style, utilisez les valeurs ci-dessus
 * dans vos StyleSheet.create() ou remplacez le thème actif
 */
