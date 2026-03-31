import React from "react";
import { TextInput } from "react-native";

import { useAppTheme } from "../../hooks/useAppTheme";
import { makeTestId } from "../../lib/testIds";
import type { ModuleField } from "../../types";
import { FieldFrame } from "./FieldFrame";

interface NumberFieldProps {
  field: ModuleField;
  value: number | undefined;
  onChange: (value: number | undefined) => void;
  disabled?: boolean;
  testIDBase?: string;
}

export function NumberField({ field, value, onChange, disabled, testIDBase }: NumberFieldProps) {
  const palette = useAppTheme();

  return (
    <FieldFrame field={field} testID={testIDBase}>
      <TextInput
        testID={testIDBase ? makeTestId(testIDBase, "input") : undefined}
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
