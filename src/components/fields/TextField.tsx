import React from "react";
import { TextInput } from "react-native";

import { useAppTheme } from "../../hooks/useAppTheme";
import { makeTestId } from "../../lib/testIds";
import { FieldFrame } from "./FieldFrame";
import type { ModuleField } from "../../types";

interface TextFieldProps {
  field: ModuleField;
  value: string | undefined;
  onChange: (value: string) => void;
  disabled?: boolean;
  testIDBase?: string;
}

export function TextField({ field, value, onChange, disabled, testIDBase }: TextFieldProps) {
  const palette = useAppTheme();

  return (
    <FieldFrame field={field} testID={testIDBase}>
      <TextInput
        testID={testIDBase ? makeTestId(testIDBase, "input") : undefined}
        editable={!disabled}
        multiline
        value={value ?? ""}
        onChangeText={onChange}
        placeholder={field.placeholder ?? "Write something meaningful..."}
        placeholderTextColor={palette.textMuted}
        style={{
          borderRadius: 14,
          borderWidth: 1,
          borderColor: palette.border,
          backgroundColor: palette.badge,
          color: palette.text,
          minHeight: 100,
          paddingHorizontal: 14,
          paddingVertical: 12,
          textAlignVertical: "top",
          fontSize: 15,
          lineHeight: 22
        }}
      />
    </FieldFrame>
  );
}
