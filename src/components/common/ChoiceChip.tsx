import React from "react";
import { Animated, Pressable, StyleSheet, Text, type ViewStyle } from "react-native";

import { useAppTheme } from "../../hooks/useAppTheme";
import { usePressScale } from "../../hooks/usePressScale";
import { typography } from "../../lib/typography";
import { triggerSelectionHaptic } from "../../services/haptics";

interface ChoiceChipProps {
  label: string;
  selected?: boolean;
  onPress: () => void;
  style?: ViewStyle;
  testID?: string;
}

export function ChoiceChip({ label, selected, onPress, style, testID }: ChoiceChipProps) {
  const palette = useAppTheme();
  const { scaleStyle, onPressIn, onPressOut } = usePressScale(0.96);

  return (
    <Animated.View style={scaleStyle}>
      <Pressable
        testID={testID}
        onPress={() => {
          void triggerSelectionHaptic();
          onPress();
        }}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        style={[
          styles.chip,
          {
            backgroundColor: selected ? palette.primary : palette.badge,
            borderColor: selected ? palette.primary : palette.border
          },
          style
        ]}
      >
        <Text style={[styles.label, { color: selected ? palette.textInverse : palette.text }]}>{label}</Text>
      </Pressable>
    </Animated.View>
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
    ...typography.secondaryStrong
  }
});
