import React from "react";
import { Platform, StyleSheet, View, type ViewStyle } from "react-native";

import { useAppTheme } from "../../hooks/useAppTheme";

interface SectionCardProps {
  children: React.ReactNode;
  style?: ViewStyle;
}

export function SectionCard({ children, style }: SectionCardProps) {
  const palette = useAppTheme();
  const shadowStyle =
    Platform.OS === "web"
      ? {
          boxShadow: `0px 10px 24px ${palette.shadow}`
        }
      : {
          shadowColor: palette.shadow,
          shadowOffset: {
            width: 0,
            height: 10
          },
          shadowOpacity: 0.08,
          shadowRadius: 24,
          elevation: 4
        };

  return (
    <View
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
