import React from "react";
import { StyleSheet, TextInput, View } from "react-native";

import { useAppTheme } from "../../hooks/useAppTheme";
import { FieldFrame } from "./FieldFrame";
import type { ModuleField } from "../../types";

interface DurationFieldProps {
  field: ModuleField;
  value: number | undefined;
  onChange: (value: number | undefined) => void;
  disabled?: boolean;
}

export function DurationField({ field, value, onChange, disabled }: DurationFieldProps) {
  const palette = useAppTheme();
  const hours = value ? Math.floor(value / 60) : 0;
  const minutes = value ? value % 60 : 0;

  return (
    <FieldFrame field={field}>
      <View style={styles.row}>
        <TextInput
          editable={!disabled}
          keyboardType="number-pad"
          value={String(hours)}
          onChangeText={(text) => onChange((Number(text || "0") * 60) + minutes)}
          placeholder="Hours"
          placeholderTextColor={palette.textMuted}
          style={[
            styles.input,
            {
              borderColor: palette.border,
              backgroundColor: palette.badge,
              color: palette.text
            }
          ]}
        />
        <TextInput
          editable={!disabled}
          keyboardType="number-pad"
          value={String(minutes)}
          onChangeText={(text) => onChange((hours * 60) + Number(text || "0"))}
          placeholder="Minutes"
          placeholderTextColor={palette.textMuted}
          style={[
            styles.input,
            {
              borderColor: palette.border,
              backgroundColor: palette.badge,
              color: palette.text
            }
          ]}
        />
      </View>
    </FieldFrame>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: 10
  },
  input: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16
  }
});

