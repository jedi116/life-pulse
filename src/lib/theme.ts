import type { ThemePreference } from "../types";

export interface AppPalette {
  background: string;
  card: string;
  cardAlt: string;
  text: string;
  textMuted: string;
  border: string;
  primary: string;
  success: string;
  warning: string;
  danger: string;
  shadow: string;
  badge: string;
}

export const lightPalette: AppPalette = {
  background: "#F8FAFC",
  card: "#FFFFFF",
  cardAlt: "#EEF2FF",
  text: "#0F172A",
  textMuted: "#475569",
  border: "#E2E8F0",
  primary: "#6366F1",
  success: "#22C55E",
  warning: "#F59E0B",
  danger: "#EF4444",
  shadow: "rgba(15, 23, 42, 0.08)",
  badge: "#E2E8F0"
};

export const darkPalette: AppPalette = {
  background: "#020617",
  card: "#0F172A",
  cardAlt: "#172554",
  text: "#F8FAFC",
  textMuted: "#CBD5E1",
  border: "#1E293B",
  primary: "#818CF8",
  success: "#4ADE80",
  warning: "#FBBF24",
  danger: "#F87171",
  shadow: "rgba(15, 23, 42, 0.5)",
  badge: "#1E293B"
};

export function resolvePalette(preference: ThemePreference, systemScheme: "light" | "dark" | null | undefined) {
  if (preference === "dark") {
    return darkPalette;
  }

  if (preference === "light") {
    return lightPalette;
  }

  return systemScheme === "dark" ? darkPalette : lightPalette;
}

