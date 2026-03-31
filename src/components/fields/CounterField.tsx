import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { useAppTheme } from "../../hooks/useAppTheme";
import { makeTestId } from "../../lib/testIds";
import { FieldFrame } from "./FieldFrame";
import type { ModuleField } from "../../types";

interface CounterFieldProps {
  field: ModuleField;
  value: number | undefined;
  onChange: (value: number) => void;
  disabled?: boolean;
  testIDBase?: string;
}

export function CounterField({ field, value, onChange, disabled, testIDBase }: CounterFieldProps) {
  const palette = useAppTheme();
  const safeValue = value ?? 0;

  return (
    <FieldFrame field={field} testID={testIDBase}>
      <View style={styles.row}>
        <Pressable
          testID={testIDBase ? makeTestId(testIDBase, "decrement") : undefined}
          disabled={disabled}
          onPress={() => onChange(Math.max(0, safeValue - 1))}
          style={[styles.button, { backgroundColor: palette.badge, borderColor: palette.border }]}
        >
          <Text style={[styles.buttonText, { color: palette.text }]}>-</Text>
        </Pressable>
        <View testID={testIDBase ? makeTestId(testIDBase, "value") : undefined} style={[styles.valueWrap, { backgroundColor: palette.cardAlt }]}>
          <Text style={[styles.value, { color: palette.text }]}>{safeValue}</Text>
        </View>
        <Pressable
          testID={testIDBase ? makeTestId(testIDBase, "increment") : undefined}
          disabled={disabled}
          onPress={() => onChange(safeValue + 1)}
          style={[styles.button, { backgroundColor: palette.primary, borderColor: palette.primary }]}
        >
          <Text style={[styles.buttonText, { color: "#FFFFFF" }]}>+</Text>
        </Pressable>
      </View>
    </FieldFrame>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12
  },
  button: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center"
  },
  valueWrap: {
    flex: 1,
    borderRadius: 16,
    paddingVertical: 12,
    alignItems: "center"
  },
  value: {
    fontSize: 20,
    fontWeight: "800"
  },
  buttonText: {
    fontSize: 24,
    fontWeight: "700"
  }
});
