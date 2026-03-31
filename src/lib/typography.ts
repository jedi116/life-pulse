import { StyleSheet, Text, TextInput } from "react-native";

export const APP_FONT_FAMILY = {
  regular: "PlusJakartaSans_400Regular",
  medium: "PlusJakartaSans_500Medium",
  semibold: "PlusJakartaSans_600SemiBold",
  bold: "PlusJakartaSans_700Bold",
  extrabold: "PlusJakartaSans_800ExtraBold"
} as const;

export const typography = {
  screenTitle: {
    fontFamily: APP_FONT_FAMILY.extrabold,
    fontSize: 30,
    lineHeight: 34
  },
  screenSubtitle: {
    fontFamily: APP_FONT_FAMILY.regular,
    fontSize: 15,
    lineHeight: 22
  },
  sectionTitle: {
    fontFamily: APP_FONT_FAMILY.semibold,
    fontSize: 19,
    lineHeight: 24
  },
  cardTitle: {
    fontFamily: APP_FONT_FAMILY.semibold,
    fontSize: 16,
    lineHeight: 20
  },
  body: {
    fontFamily: APP_FONT_FAMILY.regular,
    fontSize: 14,
    lineHeight: 20
  },
  bodyStrong: {
    fontFamily: APP_FONT_FAMILY.semibold,
    fontSize: 14,
    lineHeight: 20
  },
  secondary: {
    fontFamily: APP_FONT_FAMILY.regular,
    fontSize: 13,
    lineHeight: 18
  },
  secondaryStrong: {
    fontFamily: APP_FONT_FAMILY.medium,
    fontSize: 13,
    lineHeight: 18
  },
  caption: {
    fontFamily: APP_FONT_FAMILY.regular,
    fontSize: 12,
    lineHeight: 16
  },
  chip: {
    fontFamily: APP_FONT_FAMILY.medium,
    fontSize: 11,
    lineHeight: 14
  },
  button: {
    fontFamily: APP_FONT_FAMILY.bold,
    fontSize: 14,
    lineHeight: 18
  },
  tabLabel: {
    fontFamily: APP_FONT_FAMILY.medium,
    fontSize: 10,
    lineHeight: 12
  },
  heroNumber: {
    fontFamily: APP_FONT_FAMILY.extrabold,
    fontSize: 52,
    lineHeight: 56
  }
} as const;

let didConfigureDefaults = false;

export function configureTypographyDefaults() {
  if (didConfigureDefaults) {
    return;
  }

  const TextComponent = Text as typeof Text & {
    defaultProps?: {
      style?: unknown;
    };
  };
  const TextInputComponent = TextInput as typeof TextInput & {
    defaultProps?: {
      style?: unknown;
    };
  };

  TextComponent.defaultProps = TextComponent.defaultProps ?? {};
  TextComponent.defaultProps.style = StyleSheet.compose(TextComponent.defaultProps.style as never, {
    fontFamily: APP_FONT_FAMILY.regular
  });

  TextInputComponent.defaultProps = TextInputComponent.defaultProps ?? {};
  TextInputComponent.defaultProps.style = StyleSheet.compose(TextInputComponent.defaultProps.style as never, {
    fontFamily: APP_FONT_FAMILY.medium
  });

  didConfigureDefaults = true;
}
