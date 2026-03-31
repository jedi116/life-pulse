import React from "react";
import { StyleSheet, View } from "react-native";

import { ChoiceChip } from "../common/ChoiceChip";
import { makeTestId, slugifyTestSegment } from "../../lib/testIds";
import { FieldFrame } from "./FieldFrame";
import type { ModuleField } from "../../types";

interface SelectFieldProps {
  field: ModuleField;
  value: string | undefined;
  onChange: (value: string) => void;
  disabled?: boolean;
  testIDBase?: string;
}

export function SelectField({ field, value, onChange, disabled, testIDBase }: SelectFieldProps) {
  return (
    <FieldFrame field={field} testID={testIDBase}>
      <View style={styles.options}>
        {(field.options ?? []).map((option) => (
          <ChoiceChip
            key={option}
            label={option}
            testID={testIDBase ? makeTestId(testIDBase, "option", slugifyTestSegment(option)) : undefined}
            selected={value === option}
            onPress={() => {
              if (!disabled) {
                onChange(option);
              }
            }}
          />
        ))}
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
