import { useColorScheme } from "react-native";

import { DEFAULT_USER_SETTINGS } from "../lib/constants";
import { resolvePalette } from "../lib/theme";
import { useAppContext } from "../contexts/AppContext";

export function useAppTheme() {
  const colorScheme = useColorScheme();
  const { user } = useAppContext();
  const normalizedScheme = colorScheme === "light" || colorScheme === "dark" ? colorScheme : null;

  return resolvePalette(
    user?.settings.themeMode ?? DEFAULT_USER_SETTINGS.themeMode,
    user?.settings.themeStyle ?? DEFAULT_USER_SETTINGS.themeStyle,
    normalizedScheme
  );
}
