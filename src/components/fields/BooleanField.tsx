import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { useAppTheme } from "../../hooks/useAppTheme";
import { makeTestId } from "../../lib/testIds";
import { FieldFrame } from "./FieldFrame";
import type { ModuleField } from "../../types";

interface BooleanFieldProps {
  field: ModuleField;
  value: boolean | undefined;
  onChange: (value: boolean) => void;
  disabled?: boolean;
  testIDBase?: string;
}

export function BooleanField({ field, value, onChange, disabled, testIDBase }: BooleanFieldProps) {
  const palette = useAppTheme();

  return (
    <FieldFrame field={field} testID={testIDBase}>
      <View style={styles.row}>
        {[true, false].map((option) => {
          const selected = value === option;
          return (
            <Pressable
              key={String(option)}
              testID={testIDBase ? makeTestId(testIDBase, option ? "yes" : "no") : undefined}
              disabled={disabled}
              onPress={() => onChange(option)}
              style={[
                styles.button,
                {
                  backgroundColor: selected ? (option ? palette.success : palette.danger) : palette.badge,
                  borderColor: selected ? "transparent" : palette.border
                }
              ]}
            >
              <Text style={[styles.label, { color: selected ? "#FFFFFF" : palette.text }]}>
                {option ? "Yes" : "No"}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </FieldFrame>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: 10
  },
  button: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 12,
    alignItems: "center"
  },
  label: {
    fontSize: 15,
    fontWeight: "700"
  }
});
