import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { LogScreen } from "../screens/log/LogScreen";
import type { LogStackParamList } from "../types/navigation";

const Stack = createNativeStackNavigator<LogStackParamList>();

export function LogStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen name="Log" component={LogScreen} options={{ headerShown: false }} />
    </Stack.Navigator>
  );
}

