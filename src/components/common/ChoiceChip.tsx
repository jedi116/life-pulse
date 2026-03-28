import React from "react";
import { Pressable, StyleSheet, Text, type ViewStyle } from "react-native";

import { useAppTheme } from "../../hooks/useAppTheme";

interface ChoiceChipProps {
  label: string;
  selected?: boolean;
  onPress: () => void;
  style?: ViewStyle;
}

export function ChoiceChip({ label, selected, onPress, style }: ChoiceChipProps) {
  const palette = useAppTheme();

  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.chip,
        {
          backgroundColor: selected ? palette.primary : palette.badge,
          borderColor: selected ? palette.primary : palette.border
        },
        style
      ]}
    >
      <Text style={[styles.label, { color: selected ? "#FFFFFF" : palette.text }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10
  },
  label: {
    fontSize: 14,
    fontWeight: "600"
  }
});

