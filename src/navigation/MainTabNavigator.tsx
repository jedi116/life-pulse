import React from "react";
import { Home, PlusCircle, Settings, TrendingUp } from "@tamagui/lucide-icons";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";

import { useAppTheme } from "../hooks/useAppTheme";
import { DashboardStack } from "./DashboardStack";
import { LogStack } from "./LogStack";
import { TrendsStack } from "./TrendsStack";
import { SettingsStack } from "./SettingsStack";
import type { MainTabParamList } from "../types/navigation";

const Tab = createBottomTabNavigator<MainTabParamList>();

export function MainTabNavigator() {
  const palette = useAppTheme();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: palette.card,
          borderTopColor: palette.border,
          height: 72,
          paddingTop: 8,
          paddingBottom: 8
        },
        tabBarActiveTintColor: palette.primary,
        tabBarInactiveTintColor: palette.textMuted
      }}
    >
      <Tab.Screen
        name="DashboardTab"
        component={DashboardStack}
        options={{
          title: "Home",
          tabBarIcon: ({ color, size }) => <Home color={color} size={size} />
        }}
      />
      <Tab.Screen
        name="LogTab"
        component={LogStack}
        options={{
          title: "Log",
          tabBarIcon: ({ color, size }) => <PlusCircle color={color} size={size} />
        }}
      />
      <Tab.Screen
        name="TrendsTab"
        component={TrendsStack}
        options={{
          title: "Trends",
          tabBarIcon: ({ color, size }) => <TrendingUp color={color} size={size} />
        }}
      />
      <Tab.Screen
        name="SettingsTab"
        component={SettingsStack}
        options={{
          title: "Settings",
          tabBarIcon: ({ color, size }) => <Settings color={color} size={size} />
        }}
      />
    </Tab.Navigator>
  );
}

