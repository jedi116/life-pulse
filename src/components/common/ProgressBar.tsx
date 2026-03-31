import React from "react";
import { StyleSheet, View } from "react-native";

import { useAppTheme } from "../../hooks/useAppTheme";

interface ProgressBarProps {
  value: number;
  color?: string;
  height?: number;
}

export function ProgressBar({ value, color, height = 10 }: ProgressBarProps) {
  const palette = useAppTheme();

  return (
    <View style={[styles.track, { backgroundColor: palette.scoreRingTrack, height }]}>
      <View
        style={[
          styles.fill,
          {
            backgroundColor: color ?? palette.primary,
            width: `${Math.max(0, Math.min(100, value))}%`
          }
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    borderRadius: 999,
    overflow: "hidden"
  },
  fill: {
    height: "100%",
    borderRadius: 999
  }
});
