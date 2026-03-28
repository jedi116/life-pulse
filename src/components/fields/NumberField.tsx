import React from "react";
import { TextInput } from "react-native";

import { useAppTheme } from "../../hooks/useAppTheme";
import type { ModuleField } from "../../types";
import { FieldFrame } from "./FieldFrame";

interface NumberFieldProps {
  field: ModuleField;
  value: number | undefined;
  onChange: (value: number | undefined) => void;
  disabled?: boolean;
}

export function NumberField({ field, value, onChange, disabled }: NumberFieldProps) {
  const palette = useAppTheme();

  return (
    <FieldFrame field={field}>
      <TextInput
        editable={!disabled}
        keyboardType="numeric"
        placeholder={field.placeholder ?? "Enter a number"}
        placeholderTextColor={palette.textMuted}
        value={value === undefined ? "" : String(value)}
        onChangeText={(text) => onChange(text.length === 0 ? undefined : Number(text))}
        style={{
          borderRadius: 14,
          borderWidth: 1,
          borderColor: palette.border,
          backgroundColor: palette.badge,
          color: palette.text,
          paddingHorizontal: 14,
          paddingVertical: 12,
          fontSize: 16
        }}
      />
    </FieldFrame>
  );
}

