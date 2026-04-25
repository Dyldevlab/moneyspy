import { Redirect, Tabs } from "expo-router";
import React from "react";
import { ActivityIndicator, Platform, StyleSheet, View } from "react-native";

import { HapticTab } from "@/components/haptic-tab";
import TabBarBackground from "@/components/TabBarBackground";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useAuth } from "@/contexts/AuthContext";
import { Theme, useTheme } from "@/contexts/ThemeContext";

type IconName = React.ComponentProps<typeof IconSymbol>['name'];

function TabIcon({
  name,
  focused,
  theme,
}: {
  name: IconName;
  focused: boolean;
  theme: Theme;
}) {
  const inactiveColor =
    theme.mode === 'dark' ? 'rgba(255, 255, 255, 0.55)' : 'rgba(15, 23, 42, 0.55)';

  return (
    <View style={[tabIconStyles.wrapper, focused && { backgroundColor: theme.colors.primary }]}>
      <IconSymbol
        name={name}
        size={focused ? 22 : 24}
        color={focused ? theme.colors.textOnPrimary : inactiveColor}
        weight={focused ? 'semibold' : 'regular'}
      />
    </View>
  );
}

const tabIconStyles = StyleSheet.create({
  wrapper: {
    width: 56,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default function TabLayout() {
  const { theme, mode } = useTheme();
  const { session, loading } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  if (!session) {
    return <Redirect href="/login" />;
  }

  const inactiveColor = mode === 'dark' ? 'rgba(255, 255, 255, 0.55)' : 'rgba(15, 23, 42, 0.55)';

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: theme.colors.text,
        tabBarInactiveTintColor: inactiveColor,
        headerShown: false,
        tabBarButton: HapticTab,
        tabBarBackground: TabBarBackground,
        tabBarStyle: Platform.select({
          ios: {
            position: "absolute",
            height: 85,
            paddingBottom: 25,
            paddingTop: 10,
            borderTopWidth: 0,
            elevation: 0,
          },
          default: {
            height: 90,
            paddingBottom: 22,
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
        sceneStyle: {
          backgroundColor: "transparent",
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Accueil",
          tabBarIcon: ({ focused }) => <TabIcon name="house.fill" focused={focused} theme={theme} />,
        }}
      />
      <Tabs.Screen
        name="categories"
        options={{
          title: "Catégories",
          tabBarIcon: ({ focused }) => <TabIcon name="tag.fill" focused={focused} theme={theme} />,
        }}
      />
      <Tabs.Screen
        name="calendar"
        options={{
          title: "Calendrier",
          tabBarIcon: ({ focused }) => <TabIcon name="calendar" focused={focused} theme={theme} />,
        }}
      />
      <Tabs.Screen
        name="graphs"
        options={{
          title: "Graphiques",
          tabBarIcon: ({ focused }) => <TabIcon name="chart.bar.fill" focused={focused} theme={theme} />,
        }}
      />
    </Tabs>
  );
}
