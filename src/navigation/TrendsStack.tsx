import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { FieldTrendScreen } from "../screens/trends/FieldTrendScreen";
import { TrendsScreen } from "../screens/trends/TrendsScreen";
import type { TrendsStackParamList } from "../types/navigation";

const Stack = createNativeStackNavigator<TrendsStackParamList>();

export function TrendsStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen name="Trends" component={TrendsScreen} options={{ headerShown: false }} />
      <Stack.Screen name="FieldTrend" component={FieldTrendScreen} options={{ title: "Field Trend" }} />
    </Stack.Navigator>
  );
}

