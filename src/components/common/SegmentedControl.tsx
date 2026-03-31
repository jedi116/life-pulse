import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { useAppTheme } from "../../hooks/useAppTheme";
import { typography } from "../../lib/typography";
import { makeTestId, slugifyTestSegment } from "../../lib/testIds";
import { triggerSelectionHaptic } from "../../services/haptics";

interface SegmentedControlProps<T extends string | number> {
  options: ReadonlyArray<{ label: string; value: T }>;
  value: T;
  onChange: (value: T) => void;
  testIDPrefix?: string;
}

export function SegmentedControl<T extends string | number>({ options, value, onChange, testIDPrefix }: SegmentedControlProps<T>) {
  const palette = useAppTheme();

  return (
    <View style={[styles.container, { backgroundColor: palette.badge, borderColor: palette.border }]}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            testID={testIDPrefix ? makeTestId(testIDPrefix, slugifyTestSegment(option.value)) : undefined}
            onPress={() => {
              void triggerSelectionHaptic();
              onChange(option.value);
            }}
            style={[
              styles.option,
              {
                backgroundColor: active ? palette.surface : "transparent"
              }
            ]}
          >
            <Text
              style={[
                styles.label,
                {
                  color: active ? palette.text : palette.textMuted
                }
              ]}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    borderRadius: 999,
    borderWidth: 1,
    padding: 4
  },
  option: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center"
  },
  label: {
    ...typography.secondaryStrong
  }
});
