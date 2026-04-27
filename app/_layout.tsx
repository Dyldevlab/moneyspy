import { QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import "react-native-reanimated";

import { ErrorBoundary } from "@/components/ErrorBoundary";
import { Screen } from "@/components/Screen";
import { AuthProvider } from "@/contexts/AuthContext";
import { CelebrationProvider } from "@/contexts/CelebrationContext";
import { CurrencyProvider } from "@/contexts/CurrencyContext";
import { ThemeProvider, useTheme } from "@/contexts/ThemeContext";
import { ToastProvider } from "@/contexts/ToastContext";
import { queryClient } from "@/lib/queryClient";
import { initSentry } from "@/lib/sentry";

SplashScreen.preventAutoHideAsync();
initSentry();

function RootLayoutContent() {
  const { mode } = useTheme();

  return (
    <Screen>
      <ToastProvider>
        <CelebrationProvider>
          <Stack screenOptions={{ contentStyle: { backgroundColor: 'transparent' } }}>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="login" options={{ headerShown: false }} />
            <Stack.Screen name="settings" options={{ headerShown: false }} />
            <Stack.Screen name="add-transactions" options={{ headerShown: false }} />
            <Stack.Screen name="budget-setup" options={{ headerShown: false }} />
            <Stack.Screen name="weekly-recap" options={{ headerShown: false }} />
          </Stack>
          <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
        </CelebrationProvider>
      </ToastProvider>
    </Screen>
  );
}

export default function RootLayout() {
  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);
  return (
    <ErrorBoundary context="RootLayout">
      <GestureHandlerRootView style={{ flex: 1 }}>
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <ThemeProvider>
              <CurrencyProvider>
                <RootLayoutContent />
              </CurrencyProvider>
            </ThemeProvider>
          </AuthProvider>
        </QueryClientProvider>
      </GestureHandlerRootView>
    </ErrorBoundary>
  );
}
