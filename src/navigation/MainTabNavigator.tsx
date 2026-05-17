import React from "react";
import { Bot, Home, PlusCircle, Settings, TrendingUp } from "@tamagui/lucide-icons";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAppTheme } from "../hooks/useAppTheme";
import { testIds } from "../lib/testIds";
import { CoachStack } from "./CoachStack";
import { DashboardStack } from "./DashboardStack";
import { LogStack } from "./LogStack";
import { TrendsStack } from "./TrendsStack";
import { SettingsStack } from "./SettingsStack";
import type { MainTabParamList } from "../types/navigation";

const Tab = createBottomTabNavigator<MainTabParamList>();

export function MainTabNavigator() {
  const palette = useAppTheme();
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, 8);

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarHideOnKeyboard: true,
        tabBarStyle: {
          backgroundColor: palette.tabBarBg,
          borderTopColor: palette.border,
          borderTopWidth: 0.5,
          height: 60 + bottomInset,
          paddingTop: 8,
          paddingBottom: bottomInset
        },
        tabBarItemStyle: {
          marginHorizontal: 8,
          borderRadius: 999
        },
        tabBarActiveTintColor: palette.tabActive,
        tabBarInactiveTintColor: palette.tabInactive,
        tabBarActiveBackgroundColor: palette.primarySubtle
      }}
    >
      <Tab.Screen
        name="DashboardTab"
        component={DashboardStack}
        options={{
          title: "Home",
          tabBarButtonTestID: testIds.tabs.dashboard,
          tabBarIcon: ({ color }) => <Home color={color} size={22} />
        }}
      />
      <Tab.Screen
        name="CoachTab"
        component={CoachStack}
        options={{
          title: "Coach",
          tabBarButtonTestID: testIds.tabs.coach,
          tabBarIcon: ({ color }) => <Bot color={color} size={22} />
        }}
      />
      <Tab.Screen
        name="LogTab"
        component={LogStack}
        options={{
          title: "Log",
          tabBarButtonTestID: testIds.tabs.log,
          tabBarIcon: ({ color }) => <PlusCircle color={color} size={24} />
        }}
      />
      <Tab.Screen
        name="TrendsTab"
        component={TrendsStack}
        options={{
          title: "Trends",
          tabBarButtonTestID: testIds.tabs.trends,
          tabBarIcon: ({ color }) => <TrendingUp color={color} size={22} />
        }}
      />
      <Tab.Screen
        name="SettingsTab"
        component={SettingsStack}
        options={{
          title: "Settings",
          tabBarButtonTestID: testIds.tabs.settings,
          tabBarIcon: ({ color }) => <Settings color={color} size={22} />
        }}
      />
    </Tab.Navigator>
  );
}
