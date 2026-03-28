import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { useAppTheme } from "../../hooks/useAppTheme";
import { FieldFrame } from "./FieldFrame";
import type { ModuleField } from "../../types";

interface RatingFieldProps {
  field: ModuleField;
  value: number | undefined;
  onChange: (value: number) => void;
  disabled?: boolean;
}

export function RatingField({ field, value, onChange, disabled }: RatingFieldProps) {
  const palette = useAppTheme();
  const max = field.ratingMax ?? 5;

  return (
    <FieldFrame field={field}>
      <View style={styles.row}>
        {Array.from({ length: max }, (_, index) => index + 1).map((score) => (
          <Pressable
            key={score}
            disabled={disabled}
            onPress={() => onChange(score)}
            style={[
              styles.circle,
              {
                backgroundColor: score <= (value ?? 0) ? palette.primary : palette.badge,
                borderColor: palette.border
              }
            ]}
          >
            <Text style={[styles.value, { color: score <= (value ?? 0) ? "#FFFFFF" : palette.text }]}>{score}</Text>
          </Pressable>
        ))}
      </View>
    </FieldFrame>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10
  },
  circle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center"
  },
  value: {
    fontSize: 15,
    fontWeight: "700"
  }
});

