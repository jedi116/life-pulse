import { useColorScheme } from "react-native";

import { resolvePalette } from "../lib/theme";
import { useAppContext } from "../contexts/AppContext";

export function useAppTheme() {
  const colorScheme = useColorScheme();
  const { user } = useAppContext();
  const normalizedScheme = colorScheme === "light" || colorScheme === "dark" ? colorScheme : null;

  return resolvePalette(user?.settings.theme ?? "system", normalizedScheme);
}
