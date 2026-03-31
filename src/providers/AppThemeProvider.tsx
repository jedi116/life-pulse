import React, { useEffect, useMemo } from "react";
import { View, useColorScheme } from "react-native";
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
  useFonts
} from "@expo-google-fonts/plus-jakarta-sans";
import { StatusBar } from "expo-status-bar";
import { TamaguiProvider, Theme } from "tamagui";

import { useAppContext } from "../contexts/AppContext";
import tamaguiConfig from "../../tamagui.build.config.cjs";
import { DEFAULT_USER_SETTINGS } from "../lib/constants";
import { configureTypographyDefaults } from "../lib/typography";
import { resolvePalette, resolveThemeName } from "../lib/theme";

interface AppThemeProviderProps {
  children: React.ReactNode;
}

export function AppThemeProvider({ children }: AppThemeProviderProps) {
  const systemScheme = useColorScheme();
  const { user } = useAppContext();
  const normalizedScheme = systemScheme === "dark" ? "dark" : "light";
  const themeMode = user?.settings.themeMode ?? DEFAULT_USER_SETTINGS.themeMode;
  const themeStyle = user?.settings.themeStyle ?? DEFAULT_USER_SETTINGS.themeStyle;
  const palette = useMemo(
    () => resolvePalette(themeMode, themeStyle, normalizedScheme),
    [normalizedScheme, themeMode, themeStyle]
  );
  const activeTheme = useMemo(
    () => resolveThemeName(normalizedScheme, themeMode, themeStyle),
    [normalizedScheme, themeMode, themeStyle]
  );
  const [fontsLoaded] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold
  });

  useEffect(() => {
    if (fontsLoaded) {
      configureTypographyDefaults();
    }
  }, [fontsLoaded]);

  if (!fontsLoaded) {
    return <View style={{ flex: 1, backgroundColor: palette.background }} />;
  }

  return (
    <TamaguiProvider config={tamaguiConfig} defaultTheme={activeTheme}>
      <Theme name={activeTheme}>
        <StatusBar style={palette.statusBarStyle} />
        {children}
      </Theme>
    </TamaguiProvider>
  );
}
