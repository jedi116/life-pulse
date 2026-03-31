import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { useAppTheme } from "../../hooks/useAppTheme";
import type { ModuleField } from "../../types";

interface FieldFrameProps {
  field: ModuleField;
  children: React.ReactNode;
  testID?: string;
}

export function FieldFrame({ field, children, testID }: FieldFrameProps) {
  const palette = useAppTheme();

  return (
    <View testID={testID} style={[styles.container, { borderColor: palette.border, backgroundColor: palette.card }]}>
      <View style={styles.header}>
        <Text style={[styles.label, { color: palette.text }]}>{field.label}</Text>
        <Text style={[styles.meta, { color: palette.textMuted }]}>
          {field.required ? "Required" : "Optional"}
          {field.unit ? ` · ${field.unit}` : ""}
        </Text>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    gap: 10
  },
  header: {
    gap: 4
  },
  label: {
    fontSize: 16,
    fontWeight: "700"
  },
  meta: {
    fontSize: 12
  }
});
