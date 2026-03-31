import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { useAppTheme } from "../../hooks/useAppTheme";
import { typography } from "../../lib/typography";

interface AuthNoticeProps {
  message?: string | null;
  tone?: "info" | "error" | "success";
}

export function AuthNotice({ message, tone = "info" }: AuthNoticeProps) {
  const palette = useAppTheme();

  if (!message) {
    return null;
  }

  const toneStyles =
    tone === "error"
      ? {
          backgroundColor: palette.dangerSubtle,
          borderColor: palette.danger,
          textColor: palette.danger
        }
      : tone === "success"
        ? {
            backgroundColor: palette.successSubtle,
            borderColor: palette.success,
            textColor: palette.success
          }
        : {
            backgroundColor: palette.primarySubtle,
            borderColor: palette.primary,
            textColor: palette.primaryText
          };

  return (
    <View style={[styles.container, { backgroundColor: toneStyles.backgroundColor, borderColor: toneStyles.borderColor }]}>
      <Text style={[styles.message, { color: toneStyles.textColor }]}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12
  },
  message: {
    ...typography.secondaryStrong
  }
});
