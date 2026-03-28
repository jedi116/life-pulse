import React from "react";
import { StyleSheet, Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";

import { useAppTheme } from "../../hooks/useAppTheme";

interface ProgressRingProps {
  value: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  label?: string;
  secondaryLabel?: string;
}

export function ProgressRing({
  value,
  size = 88,
  strokeWidth = 10,
  color,
  label,
  secondaryLabel
}: ProgressRingProps) {
  const palette = useAppTheme();
  const clamped = Math.max(0, Math.min(100, value));
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg width={size} height={size}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={palette.badge}
          strokeWidth={strokeWidth}
          fill="transparent"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color ?? palette.primary}
          strokeWidth={strokeWidth}
          fill="transparent"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <View style={styles.labelWrap}>
        <Text style={[styles.label, { color: palette.text }]}>{label ?? `${Math.round(clamped)}%`}</Text>
        {secondaryLabel ? <Text style={[styles.secondary, { color: palette.textMuted }]}>{secondaryLabel}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center"
  },
  labelWrap: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center"
  },
  label: {
    fontSize: 18,
    fontWeight: "800"
  },
  secondary: {
    fontSize: 11,
    fontWeight: "600"
  }
});

