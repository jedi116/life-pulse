import React from "react";
import { StatusBar } from "expo-status-bar";
import { TamaguiProvider } from "tamagui";
import { SafeAreaProvider } from "react-native-safe-area-context";

import tamaguiConfig from "./tamagui.config";
import { AppProvider } from "./src/contexts/AppContext";
import { RootNavigator } from "./src/navigation/RootNavigator";

export default function App() {
  return (
    <TamaguiProvider config={tamaguiConfig}>
      <SafeAreaProvider>
        <AppProvider>
          <StatusBar style="auto" />
          <RootNavigator />
        </AppProvider>
      </SafeAreaProvider>
    </TamaguiProvider>
  );
}

