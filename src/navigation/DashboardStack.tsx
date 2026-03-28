import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { DashboardScreen } from "../screens/dashboard/DashboardScreen";
import { ModuleDetailScreen } from "../screens/dashboard/ModuleDetailScreen";
import type { DashboardStackParamList } from "../types/navigation";

const Stack = createNativeStackNavigator<DashboardStackParamList>();

export function DashboardStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen name="Dashboard" component={DashboardScreen} options={{ headerShown: false }} />
      <Stack.Screen name="ModuleDetail" component={ModuleDetailScreen} options={{ title: "Module Detail" }} />
    </Stack.Navigator>
  );
}

