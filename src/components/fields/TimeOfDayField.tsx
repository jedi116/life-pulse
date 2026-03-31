import React from "react";
import { TextInput } from "react-native";

import { useAppTheme } from "../../hooks/useAppTheme";
import { formatTimeOfDay } from "../../lib/dateUtils";
import { makeTestId } from "../../lib/testIds";
import { FieldFrame } from "./FieldFrame";
import type { ModuleField } from "../../types";

interface TimeOfDayFieldProps {
  field: ModuleField;
  value: string | undefined;
  onChange: (value: string) => void;
  disabled?: boolean;
  testIDBase?: string;
}

export function TimeOfDayField({ field, value, onChange, disabled, testIDBase }: TimeOfDayFieldProps) {
  const palette = useAppTheme();
  const displayValue = value && /^\d{2}:\d{2}$/.test(value) ? ` (${formatTimeOfDay(value)})` : "";

  return (
    <FieldFrame field={{ ...field, label: `${field.label}${displayValue}` }} testID={testIDBase}>
      <TextInput
        testID={testIDBase ? makeTestId(testIDBase, "input") : undefined}
        editable={!disabled}
        value={value ?? ""}
        onChangeText={onChange}
        placeholder="HH:mm"
        placeholderTextColor={palette.textMuted}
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
