import React from "react";
import { Platform, StyleSheet, View, type ViewStyle } from "react-native";

import { useAppTheme } from "../../hooks/useAppTheme";

interface SectionCardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  testID?: string;
}

export function SectionCard({ children, style, testID }: SectionCardProps) {
  const palette = useAppTheme();
  const shadowStyle =
    Platform.OS === "web"
      ? {
          boxShadow: `0px 12px 28px ${palette.shadow}`
        }
      : {
          shadowColor: palette.shadow,
          shadowOffset: {
            width: 0,
            height: 12
          },
          shadowOpacity: palette.isDark ? 0.18 : 0.1,
          shadowRadius: 28,
          elevation: 5
        };

  return (
    <View
      testID={testID}
      style={[
        styles.card,
        {
          backgroundColor: palette.card,
          borderColor: palette.border
        },
        shadowStyle,
        style
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 18,
    gap: 14
  }
});
