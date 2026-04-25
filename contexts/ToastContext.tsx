import { IconSymbol } from '@/components/ui/icon-symbol';
import { useTheme } from '@/contexts/ThemeContext';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

type ToastOptions = {
  type?: ToastType;
  duration?: number;
};

type ToastState = {
  id: number;
  message: string;
  type: ToastType;
};

type ToastContextType = {
  showToast: (message: string, options?: ToastOptions) => void;
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
  warning: (message: string) => void;
};

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<ToastState | null>(null);
  const idRef = useRef(0);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((message: string, options?: ToastOptions) => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    idRef.current += 1;
    const id = idRef.current;
    setToast({ id, message, type: options?.type ?? 'info' });

    timeoutRef.current = setTimeout(() => {
      setToast((current) => (current?.id === id ? null : current));
    }, options?.duration ?? 2500);
  }, []);

  const value = useMemo<ToastContextType>(
    () => ({
      showToast,
      success: (m) => showToast(m, { type: 'success' }),
      error: (m) => showToast(m, { type: 'error' }),
      info: (m) => showToast(m, { type: 'info' }),
      warning: (m) => showToast(m, { type: 'warning' }),
    }),
    [showToast]
  );

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastView toast={toast} onDismiss={() => setToast(null)} />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return context;
}

function ToastView({ toast, onDismiss }: { toast: ToastState | null; onDismiss: () => void }) {
  const { theme } = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const translateY = useRef(new Animated.Value(120)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (toast) {
      Animated.parallel([
        Animated.timing(translateY, {
          toValue: 0,
          duration: 280,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(translateY, {
          toValue: 120,
          duration: 240,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0,
          duration: 180,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [toast, translateY, opacity]);

  if (!toast) return null;

  const config = getToastConfig(toast.type, theme);

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[styles.container, { transform: [{ translateY }], opacity }]}
    >
      <Pressable onPress={onDismiss} style={[styles.toast, { backgroundColor: config.bg, borderColor: config.border }]}>
        <View style={[styles.iconBubble, { backgroundColor: config.iconBg }]}>
          <IconSymbol name={config.icon} size={16} color={config.iconColor} weight="bold" />
        </View>
        <Text style={[styles.message, { color: theme.colors.text }]} numberOfLines={2}>
          {toast.message}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

function getToastConfig(type: ToastType, theme: ReturnType<typeof useTheme>['theme']) {
  switch (type) {
    case 'success':
      return {
        icon: 'checkmark' as const,
        bg: theme.mode === 'dark' ? '#0f2a22' : '#ecfdf5',
        border: theme.colors.success,
        iconBg: theme.colors.success,
        iconColor: theme.colors.textOnPrimary,
      };
    case 'error':
      return {
        icon: 'xmark' as const,
        bg: theme.mode === 'dark' ? '#2a1212' : '#fef2f2',
        border: theme.colors.danger,
        iconBg: theme.colors.danger,
        iconColor: theme.colors.textOnPrimary,
      };
    case 'warning':
      return {
        icon: 'exclamationmark.triangle.fill' as const,
        bg: theme.mode === 'dark' ? '#2a2412' : '#fffbeb',
        border: theme.colors.warning,
        iconBg: theme.colors.warning,
        iconColor: theme.colors.textOnPrimary,
      };
    case 'info':
    default:
      return {
        icon: 'info.circle.fill' as const,
        bg: theme.mode === 'dark' ? '#0d2438' : '#eff6ff',
        border: theme.colors.primary,
        iconBg: theme.colors.primary,
        iconColor: theme.colors.textOnPrimary,
      };
  }
}

function makeStyles(theme: ReturnType<typeof useTheme>['theme']) {
  const { spacing, radius, shadows } = theme;
  return StyleSheet.create({
    container: {
      position: 'absolute',
      bottom: 30,
      left: spacing.xl,
      right: spacing.xl,
      zIndex: 10000,
      elevation: 10000,
    },
    toast: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      borderRadius: radius.md,
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.lg,
      borderWidth: 1,
      ...shadows.large,
    },
    iconBubble: {
      width: 28,
      height: 28,
      borderRadius: radius.full,
      justifyContent: 'center',
      alignItems: 'center',
    },
    message: {
      flex: 1,
      fontSize: 14,
      fontWeight: '600',
      lineHeight: 18,
    },
  });
}
