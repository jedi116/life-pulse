import React, { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";

import { useAppTheme } from "../../hooks/useAppTheme";
import { typography } from "../../lib/typography";

interface AppTextFieldProps extends TextInputProps {
  label: string;
  hint?: string;
  error?: string | null;
  success?: string | null;
}

export function AppTextField({ label, hint, error, success, style, ...props }: AppTextFieldProps) {
  const palette = useAppTheme();
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const metaMessage = error ?? success ?? hint;
  const metaColor = error ? palette.danger : success ? palette.success : palette.textMuted;
  const borderColor = error ? palette.danger : success ? palette.success : palette.border;
  const shouldShowPasswordToggle = Boolean(props.secureTextEntry);
  const secureTextEntry = shouldShowPasswordToggle ? !isPasswordVisible : props.secureTextEntry;
  const toggleLabel = useMemo(() => (isPasswordVisible ? "Hide" : "Show"), [isPasswordVisible]);

  return (
    <View style={styles.container}>
      <Text style={[styles.label, { color: palette.text }]}>{label}</Text>
      <View
        style={[
          styles.inputShell,
          {
            borderColor,
            backgroundColor: palette.card
          }
        ]}
      >
        <TextInput
          placeholderTextColor={palette.textMuted}
          style={[
            styles.input,
            shouldShowPasswordToggle ? styles.inputWithToggle : null,
            {
              color: palette.text,
              fontFamily: typography.bodyStrong.fontFamily
            },
            style
          ]}
          {...props}
          secureTextEntry={secureTextEntry}
        />
        {shouldShowPasswordToggle ? (
          <Pressable
            onPress={() => setIsPasswordVisible((current) => !current)}
            style={styles.toggleButton}
            accessibilityRole="button"
          >
            <Text style={[styles.toggleLabel, { color: palette.primary }]}>{toggleLabel}</Text>
          </Pressable>
        ) : null}
      </View>
      {metaMessage ? <Text style={[styles.hint, { color: metaColor }]}>{metaMessage}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 6
  },
  inputShell: {
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center"
  },
  label: {
    ...typography.bodyStrong
  },
  input: {
    flex: 1,
    paddingLeft: 14,
    paddingRight: 14,
    paddingVertical: 12,
    ...typography.body
  },
  inputWithToggle: {
    paddingRight: 4
  },
  toggleButton: {
    paddingHorizontal: 14,
    paddingVertical: 12
  },
  toggleLabel: {
    ...typography.secondaryStrong
  },
  hint: {
    ...typography.caption
  }
});
