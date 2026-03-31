const { config } = require("@tamagui/config/v3");
const { createFont, createTamagui } = require("tamagui");

// Tamagui's static extractor loads this file via Node require in EAS, so it
// needs to stay plain CommonJS and avoid importing app-local TypeScript files.
const APP_FONT_FAMILY = {
  regular: "PlusJakartaSans_400Regular",
  medium: "PlusJakartaSans_500Medium",
  semibold: "PlusJakartaSans_600SemiBold",
  bold: "PlusJakartaSans_700Bold",
  extrabold: "PlusJakartaSans_800ExtraBold"
};

const warmPaperPalette = {
  background: "#FAF7F2",
  surfaceHover: "#F7F4EE",
  surfacePressed: "#EEEAE3",
  text: "#2D2A26",
  textMuted: "#8C857A",
  border: "#E5E0D8",
  primary: "#5B8A6A",
  secondary: "#D49568",
  success: "#5B8A6A",
  warning: "#D49568",
  danger: "#C75450"
};

const warmEspressoPalette = {
  background: "#1C1410",
  surfaceHover: "#342618",
  surfacePressed: "#1A1210",
  text: "#F5E6D3",
  textMuted: "#A89080",
  border: "#3D2E22",
  primary: "#E8A87C",
  secondary: "#7DB88A",
  success: "#7DB88A",
  warning: "#E8A87C",
  danger: "#E07070"
};

const neonMinimalPalette = {
  background: "#111111",
  surfaceHover: "#222222",
  surfacePressed: "#0E0E0E",
  text: "#E8E8E8",
  textMuted: "#777777",
  border: "#2A2A2A",
  primary: "#4ADE80",
  secondary: "#FF6B35",
  success: "#4ADE80",
  warning: "#FBBF24",
  danger: "#F87171"
};

const bodyFont = createFont({
  family: APP_FONT_FAMILY.regular,
  size: config.fonts.body.size,
  lineHeight: config.fonts.body.lineHeight,
  weight: config.fonts.body.weight,
  letterSpacing: config.fonts.body.letterSpacing
});

const headingFont = createFont({
  family: APP_FONT_FAMILY.extrabold,
  size: config.fonts.heading.size,
  lineHeight: config.fonts.heading.lineHeight,
  weight: config.fonts.heading.weight,
  letterSpacing: config.fonts.heading.letterSpacing
});

const appConfig = createTamagui({
  ...config,
  defaultFont: "body",
  fonts: {
    ...config.fonts,
    body: bodyFont,
    heading: headingFont
  },
  themes: {
    ...config.themes,
    light: {
      ...config.themes.light,
      background: warmPaperPalette.background,
      color: warmPaperPalette.text,
      colorSecondary: warmPaperPalette.textMuted,
      borderColor: warmPaperPalette.border,
      primary: warmPaperPalette.primary
    },
    dark: {
      ...config.themes.dark,
      background: warmEspressoPalette.background,
      color: warmEspressoPalette.text,
      colorSecondary: warmEspressoPalette.textMuted,
      borderColor: warmEspressoPalette.border,
      primary: warmEspressoPalette.primary
    },
    warm_paper: {
      ...config.themes.light,
      background: warmPaperPalette.background,
      backgroundHover: warmPaperPalette.surfaceHover,
      backgroundPress: warmPaperPalette.surfacePressed,
      color: warmPaperPalette.text,
      colorSecondary: warmPaperPalette.textMuted,
      borderColor: warmPaperPalette.border,
      primary: warmPaperPalette.primary,
      secondary: warmPaperPalette.secondary,
      success: warmPaperPalette.success,
      warning: warmPaperPalette.warning,
      danger: warmPaperPalette.danger
    },
    warm_espresso: {
      ...config.themes.dark,
      background: warmEspressoPalette.background,
      backgroundHover: warmEspressoPalette.surfaceHover,
      backgroundPress: warmEspressoPalette.surfacePressed,
      color: warmEspressoPalette.text,
      colorSecondary: warmEspressoPalette.textMuted,
      borderColor: warmEspressoPalette.border,
      primary: warmEspressoPalette.primary,
      secondary: warmEspressoPalette.secondary,
      success: warmEspressoPalette.success,
      warning: warmEspressoPalette.warning,
      danger: warmEspressoPalette.danger
    },
    neon_minimal: {
      ...config.themes.dark,
      background: neonMinimalPalette.background,
      backgroundHover: neonMinimalPalette.surfaceHover,
      backgroundPress: neonMinimalPalette.surfacePressed,
      color: neonMinimalPalette.text,
      colorSecondary: neonMinimalPalette.textMuted,
      borderColor: neonMinimalPalette.border,
      primary: neonMinimalPalette.primary,
      secondary: neonMinimalPalette.secondary,
      success: neonMinimalPalette.success,
      warning: neonMinimalPalette.warning,
      danger: neonMinimalPalette.danger
    }
  }
});

module.exports = appConfig;
module.exports.default = appConfig;
