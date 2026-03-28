import React from "react";
import { StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";

import { useAppTheme } from "../../hooks/useAppTheme";

interface AppTextFieldProps extends TextInputProps {
  label: string;
  hint?: string;
}

export function AppTextField({ label, hint, style, ...props }: AppTextFieldProps) {
  const palette = useAppTheme();

  return (
    <View style={styles.container}>
      <Text style={[styles.label, { color: palette.text }]}>{label}</Text>
      <TextInput
        placeholderTextColor={palette.textMuted}
        style={[
          styles.input,
          {
            color: palette.text,
            borderColor: palette.border,
            backgroundColor: palette.card
          },
          style
        ]}
        {...props}
      />
      {hint ? <Text style={[styles.hint, { color: palette.textMuted }]}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 6
  },
  label: {
    fontSize: 14,
    fontWeight: "700"
  },
  input: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15
  },
  hint: {
    fontSize: 12
  }
});

