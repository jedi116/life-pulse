import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { useAppTheme } from "../../hooks/useAppTheme";
import type { TrendPoint } from "../../types";
import { TrendChart } from "./TrendChart";

interface SparklineCardProps {
  title: string;
  valueLabel: string;
  points: TrendPoint[];
  color?: string;
}

export function SparklineCard({ title, valueLabel, points, color }: SparklineCardProps) {
  const palette = useAppTheme();

  return (
    <View style={styles.container}>
      <Text style={[styles.title, { color: palette.text }]}>{title}</Text>
      <Text style={[styles.value, { color: palette.textMuted }]}>{valueLabel}</Text>
      <TrendChart title="" points={points} color={color} compact />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 8
  },
  title: {
    fontSize: 16,
    fontWeight: "800"
  },
  value: {
    fontSize: 13,
    fontWeight: "600"
  }
});
