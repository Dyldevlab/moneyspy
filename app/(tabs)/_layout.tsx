import { LinearGradient } from "expo-linear-gradient";
import { Redirect, Tabs } from "expo-router";
import React from "react";
import { ActivityIndicator, Platform } from "react-native";

import { HapticTab } from "@/components/haptic-tab";
import TabBarBackground from "@/components/TabBarBackground";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { Colors } from "@/constants/theme";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";

export default function TabLayout() {
  const { mode } = useTheme();
  const { session, loading } = useAuth();

  const gradientColors: readonly [string, string, string, string] = mode === 'dark'
    ? ["#091420", "#0d2438", "#1a4a5c", "#2d6b7f"]
    : ["#f0f9ff", "#e0f2fe", "#bae6fd", "#7dd3fc"];

  const tintColor = mode === 'dark' ? "#60a5fa" : "#3b82f6";

  if (loading) {
    return (
      <LinearGradient
        colors={gradientColors}
        style={{ flex: 1, justifyContent: "center", alignItems: "center" }}
      >
        <ActivityIndicator size="large" color={tintColor} />
      </LinearGradient>
    );
  }

  if (!session) {
    return <Redirect href="/login" />;
  }

  return (
    <LinearGradient colors={gradientColors} style={{ flex: 1 }}>
      <Tabs
        screenOptions={{
          tabBarActiveTintColor: tintColor,
          tabBarInactiveTintColor: mode === 'dark' ? 'rgba(255, 255, 255, 0.5)' : 'rgba(0, 0, 0, 0.5)',
          headerShown: false,
          tabBarButton: HapticTab,
          tabBarBackground: TabBarBackground,
          tabBarStyle: Platform.select({
            ios: {
              position: "absolute",
              height: 85,
              paddingBottom: 25,
              paddingTop: 8,
              borderTopWidth: 0,
              elevation: 0,
            },
            default: {
              height: 100,
              paddingBottom: 35,
              paddingTop: 10,
              borderTopWidth: 0,
              elevation: 0,
            },
          }),
          tabBarLabelStyle: {
            fontSize: 11,
            fontWeight: '600',
            marginTop: 4,
          },
          tabBarIconStyle: {
            marginTop: 4,
          },
          sceneStyle: {
            backgroundColor: "transparent",
          },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: "Accueil",
            tabBarIcon: ({ color, focused }) => (
              <IconSymbol
                size={focused ? 26 : 24}
                name="house.fill"
                color={color}
                weight={focused ? 'semibold' : 'regular'}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="categories"
          options={{
            title: "Catégories",
            tabBarIcon: ({ color, focused }) => (
              <IconSymbol
                size={focused ? 26 : 24}
                name="tag.fill"
                color={color}
                weight={focused ? 'semibold' : 'regular'}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="graphs"
          options={{
            title: "Graphiques",
            tabBarIcon: ({ color, focused }) => (
              <IconSymbol
                size={focused ? 26 : 24}
                name="chart.bar.fill"
                color={color}
                weight={focused ? 'semibold' : 'regular'}
              />
            ),
          }}
        />
      </Tabs>
    </LinearGradient>
  );
}
