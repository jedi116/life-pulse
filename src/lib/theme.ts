import type { ActiveThemeName, ThemeMode, ThemeStyle } from "../types";

export interface AppPalette {
  name: ActiveThemeName;
  isDark: boolean;
  statusBarStyle: "light" | "dark";
  background: string;
  backgroundSecondary: string;
  surface: string;
  surfaceHover: string;
  surfacePressed: string;
  card: string;
  cardAlt: string;
  text: string;
  textMuted: string;
  textTertiary: string;
  textInverse: string;
  border: string;
  borderHover: string;
  borderAccent: string;
  primary: string;
  primaryLight: string;
  primarySubtle: string;
  primaryText: string;
  secondary: string;
  secondaryLight: string;
  secondarySubtle: string;
  secondaryText: string;
  success: string;
  successSubtle: string;
  warning: string;
  warningSubtle: string;
  danger: string;
  dangerSubtle: string;
  info: string;
  infoSubtle: string;
  moduleFitness: string;
  moduleKnowledge: string;
  moduleSpiritual: string;
  streak: string;
  scoreRingTrack: string;
  scoreRingLow: string;
  scoreRingMid: string;
  scoreRingHigh: string;
  tabInactive: string;
  tabActive: string;
  tabBarBg: string;
  fab: string;
  fabText: string;
  badge: string;
  shadow: string;
}

export const warmPaperPalette: AppPalette = {
  name: "warm_paper",
  isDark: false,
  statusBarStyle: "dark",
  background: "#FAF7F2",
  backgroundSecondary: "#F2EDE5",
  surface: "#FFFFFF",
  surfaceHover: "#F7F4EE",
  surfacePressed: "#EEEAE3",
  card: "#FFFFFF",
  cardAlt: "#F2EDE5",
  text: "#2D2A26",
  textMuted: "#8C857A",
  textTertiary: "#B5AFA5",
  textInverse: "#FFFFFF",
  border: "#E5E0D8",
  borderHover: "#D5D0C8",
  borderAccent: "#5B8A6A",
  primary: "#5B8A6A",
  primaryLight: "#7BA88A",
  primarySubtle: "#5B8A6A15",
  primaryText: "#3D6B4A",
  secondary: "#D49568",
  secondaryLight: "#E0AC82",
  secondarySubtle: "#D4956815",
  secondaryText: "#B07A50",
  success: "#5B8A6A",
  successSubtle: "#5B8A6A15",
  warning: "#D49568",
  warningSubtle: "#D4956815",
  danger: "#C75450",
  dangerSubtle: "#C7545015",
  info: "#5878A5",
  infoSubtle: "#5878A515",
  moduleFitness: "#5B8A6A",
  moduleKnowledge: "#5878A5",
  moduleSpiritual: "#9B6EB5",
  streak: "#D49568",
  scoreRingTrack: "#E5E0D8",
  scoreRingLow: "#C75450",
  scoreRingMid: "#D49568",
  scoreRingHigh: "#5B8A6A",
  tabInactive: "#B5AFA5",
  tabActive: "#5B8A6A",
  tabBarBg: "#FAF7F2E0",
  fab: "#5B8A6A",
  fabText: "#FFFFFF",
  badge: "#F2EDE5",
  shadow: "rgba(91, 138, 106, 0.18)"
};

export const warmEspressoPalette: AppPalette = {
  name: "warm_espresso",
  isDark: true,
  statusBarStyle: "light",
  background: "#1C1410",
  backgroundSecondary: "#231A14",
  surface: "#2A1F17",
  surfaceHover: "#342618",
  surfacePressed: "#1A1210",
  card: "#2A1F17",
  cardAlt: "#231A14",
  text: "#F5E6D3",
  textMuted: "#A89080",
  textTertiary: "#6D5D50",
  textInverse: "#1C1410",
  border: "#3D2E22",
  borderHover: "#4D3A2A",
  borderAccent: "#E8A87C",
  primary: "#E8A87C",
  primaryLight: "#F0C0A0",
  primarySubtle: "#E8A87C15",
  primaryText: "#E8A87C",
  secondary: "#7DB88A",
  secondaryLight: "#9DD0A5",
  secondarySubtle: "#7DB88A15",
  secondaryText: "#7DB88A",
  success: "#7DB88A",
  successSubtle: "#7DB88A15",
  warning: "#E8A87C",
  warningSubtle: "#E8A87C15",
  danger: "#E07070",
  dangerSubtle: "#E0707015",
  info: "#7AADCF",
  infoSubtle: "#7AADCF15",
  moduleFitness: "#7DB88A",
  moduleKnowledge: "#7AADCF",
  moduleSpiritual: "#C4A0D4",
  streak: "#E8A87C",
  scoreRingTrack: "#3D2E22",
  scoreRingLow: "#E07070",
  scoreRingMid: "#E8A87C",
  scoreRingHigh: "#7DB88A",
  tabInactive: "#6D5D50",
  tabActive: "#E8A87C",
  tabBarBg: "#1C141095",
  fab: "#E8A87C",
  fabText: "#1C1410",
  badge: "#231A14",
  shadow: "rgba(232, 168, 124, 0.22)"
};

export const neonMinimalPalette: AppPalette = {
  name: "neon_minimal",
  isDark: true,
  statusBarStyle: "light",
  background: "#111111",
  backgroundSecondary: "#161616",
  surface: "#1A1A1A",
  surfaceHover: "#222222",
  surfacePressed: "#0E0E0E",
  card: "#1A1A1A",
  cardAlt: "#161616",
  text: "#E8E8E8",
  textMuted: "#777777",
  textTertiary: "#555555",
  textInverse: "#111111",
  border: "#2A2A2A",
  borderHover: "#3A3A3A",
  borderAccent: "#4ADE80",
  primary: "#4ADE80",
  primaryLight: "#86EFAC",
  primarySubtle: "#4ADE8015",
  primaryText: "#4ADE80",
  secondary: "#FF6B35",
  secondaryLight: "#FF8F60",
  secondarySubtle: "#FF6B3510",
  secondaryText: "#FF6B35",
  success: "#4ADE80",
  successSubtle: "#4ADE8015",
  warning: "#FBBF24",
  warningSubtle: "#FBBF2415",
  danger: "#F87171",
  dangerSubtle: "#F8717115",
  info: "#38BDF8",
  infoSubtle: "#38BDF815",
  moduleFitness: "#4ADE80",
  moduleKnowledge: "#38BDF8",
  moduleSpiritual: "#E879F9",
  streak: "#FB923C",
  scoreRingTrack: "#2A2A2A",
  scoreRingLow: "#F87171",
  scoreRingMid: "#FF6B35",
  scoreRingHigh: "#4ADE80",
  tabInactive: "#555555",
  tabActive: "#4ADE80",
  tabBarBg: "#11111195",
  fab: "#4ADE80",
  fabText: "#111111",
  badge: "#161616",
  shadow: "rgba(74, 222, 128, 0.22)"
};

export const paletteByThemeName: Record<ActiveThemeName, AppPalette> = {
  warm_paper: warmPaperPalette,
  warm_espresso: warmEspressoPalette,
  neon_minimal: neonMinimalPalette
};

export function resolveThemeName(
  systemColorScheme: "light" | "dark",
  themeMode: ThemeMode,
  themeStyle: ThemeStyle
): ActiveThemeName {
  const isDark = themeMode === "dark" || (themeMode === "system" && systemColorScheme === "dark");

  if (themeStyle === "neon_always") {
    return "neon_minimal";
  }

  if (isDark) {
    return themeStyle === "neon" ? "neon_minimal" : "warm_espresso";
  }

  return "warm_paper";
}

export function resolvePalette(
  themeMode: ThemeMode,
  themeStyle: ThemeStyle,
  systemScheme: "light" | "dark" | null | undefined
) {
  const normalizedScheme = systemScheme === "dark" ? "dark" : "light";
  return paletteByThemeName[resolveThemeName(normalizedScheme, themeMode, themeStyle)];
}

export function getModuleAccentColor(moduleName: string, palette: AppPalette, fallbackColor?: string) {
  switch (moduleName) {
    case "Fitness & Body":
      return palette.moduleFitness;
    case "Knowledge & Skills":
      return palette.moduleKnowledge;
    case "Spiritual Life":
      return palette.moduleSpiritual;
    case "QA Coverage":
      return palette.info;
    default:
      return fallbackColor ?? palette.primary;
  }
}

function hexToRgb(hex: string) {
  const normalized = hex.replace("#", "");
  const safeHex =
    normalized.length === 3
      ? normalized
          .split("")
          .map((value) => `${value}${value}`)
          .join("")
      : normalized;

  const value = Number.parseInt(safeHex, 16);
  return {
    r: (value >> 16) & 255,
    g: (value >> 8) & 255,
    b: value & 255
  };
}

export function withAlpha(hex: string, alpha: number) {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function getModuleTintColor(moduleName: string, palette: AppPalette, fallbackColor?: string) {
  const alpha = palette.name === "warm_paper" ? 0.05 : palette.name === "warm_espresso" ? 0.04 : 0.06;
  return withAlpha(getModuleAccentColor(moduleName, palette, fallbackColor), alpha);
}
