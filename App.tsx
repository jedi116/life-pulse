import React from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AppProvider } from "./src/contexts/AppContext";
import { RootNavigator } from "./src/navigation/RootNavigator";
import { AppInfraProvider } from "./src/providers/AppInfraProvider";
import { AppThemeProvider } from "./src/providers/AppThemeProvider";

export default function App() {
  return (
    <SafeAreaProvider>
      <AppInfraProvider>
        <AppProvider>
          <AppThemeProvider>
            <RootNavigator />
          </AppThemeProvider>
        </AppProvider>
      </AppInfraProvider>
    </SafeAreaProvider>
  );
}
