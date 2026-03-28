import { config } from "@tamagui/config/v3";
import { createTamagui } from "tamagui";

const appConfig = createTamagui({
  ...config,
  themes: {
    ...config.themes,
    light: {
      ...config.themes.light,
      brand: "#6366F1",
      success: "#22C55E",
      warning: "#F59E0B",
      danger: "#EF4444"
    },
    dark: {
      ...config.themes.dark,
      brand: "#818CF8",
      success: "#4ADE80",
      warning: "#FBBF24",
      danger: "#F87171"
    }
  }
});

export type AppConfig = typeof appConfig;

declare module "tamagui" {
  interface TamaguiCustomConfig extends AppConfig {}
}

export default appConfig;

