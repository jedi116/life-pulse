import React from "react";
import { StyleSheet, TextInput, View } from "react-native";

import { ChoiceChip } from "../common/ChoiceChip";
import { useAppTheme } from "../../hooks/useAppTheme";
import { makeTestId } from "../../lib/testIds";
import { FieldFrame } from "./FieldFrame";
import type { ModuleField } from "../../types";

interface PercentageFieldProps {
  field: ModuleField;
  value: number | undefined;
  onChange: (value: number | undefined) => void;
  disabled?: boolean;
  testIDBase?: string;
}

export function PercentageField({ field, value, onChange, disabled, testIDBase }: PercentageFieldProps) {
  const palette = useAppTheme();

  return (
    <FieldFrame field={field} testID={testIDBase}>
      <TextInput
        testID={testIDBase ? makeTestId(testIDBase, "input") : undefined}
        editable={!disabled}
        keyboardType="number-pad"
        placeholder="0-100"
        placeholderTextColor={palette.textMuted}
        value={value === undefined ? "" : String(value)}
        onChangeText={(text) => onChange(text.length === 0 ? undefined : Math.min(100, Math.max(0, Number(text))))}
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
      <View style={styles.quickSet}>
        {[25, 50, 75, 100].map((amount) => (
          <ChoiceChip
            key={amount}
            label={`${amount}%`}
            testID={testIDBase ? makeTestId(testIDBase, "preset", amount) : undefined}
            selected={value === amount}
            onPress={() => onChange(amount)}
          />
        ))}
      </View>
    </FieldFrame>
  );
}

const styles = StyleSheet.create({
  quickSet: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10
  }
});
