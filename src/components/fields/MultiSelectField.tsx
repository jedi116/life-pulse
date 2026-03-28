import React from "react";
import { StyleSheet, View } from "react-native";

import { ChoiceChip } from "../common/ChoiceChip";
import { FieldFrame } from "./FieldFrame";
import type { ModuleField } from "../../types";

interface MultiSelectFieldProps {
  field: ModuleField;
  value: string[] | undefined;
  onChange: (value: string[]) => void;
  disabled?: boolean;
}

export function MultiSelectField({ field, value, onChange, disabled }: MultiSelectFieldProps) {
  const current = value ?? [];

  return (
    <FieldFrame field={field}>
      <View style={styles.options}>
        {(field.options ?? []).map((option) => {
          const selected = current.includes(option);
          return (
            <ChoiceChip
              key={option}
              label={option}
              selected={selected}
              onPress={() => {
                if (disabled) {
                  return;
                }

                onChange(selected ? current.filter((item) => item !== option) : [...current, option]);
              }}
            />
          );
        })}
      </View>
    </FieldFrame>
  );
}

const styles = StyleSheet.create({
  options: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10
  }
});

