import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { CoachScreen } from "../screens/coach/CoachScreen";
import { GoalDetailScreen } from "../screens/coach/GoalDetailScreen";
import type { CoachStackParamList } from "../types/navigation";

const Stack = createNativeStackNavigator<CoachStackParamList>();

export function CoachStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen name="Coach" component={CoachScreen} options={{ headerShown: false }} />
      <Stack.Screen name="GoalDetail" component={GoalDetailScreen} options={{ title: "Goal Detail" }} />
    </Stack.Navigator>
  );
}
