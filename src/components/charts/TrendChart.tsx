import React from "react";
import { StyleSheet, Text, View } from "react-native";
import Svg, { Line, Polyline } from "react-native-svg";

import { useAppTheme } from "../../hooks/useAppTheme";
import type { TrendPoint } from "../../types";

interface TrendChartProps {
  title?: string;
  points: TrendPoint[];
  color?: string;
  compact?: boolean;
}

export function TrendChart({ title, points, color, compact }: TrendChartProps) {
  const palette = useAppTheme();
  const height = compact ? 120 : 210;
  const width = 320;
  const safePoints = points.length > 0 ? points : [{ date: " ", value: 0 }];
  const values = safePoints.map((point) => point.value);
  const min = Math.min(...values, 0);
  const max = Math.max(...values, 100);
  const range = Math.max(max - min, 1);
  const step = safePoints.length > 1 ? width / (safePoints.length - 1) : width;
  const polylinePoints = safePoints
    .map((point, index) => {
      const x = index * step;
      const y = height - ((point.value - min) / range) * (height - 20) - 10;
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <View style={[styles.card, { backgroundColor: palette.card, borderColor: palette.border }]}>
      {title ? <Text style={[styles.title, { color: palette.text }]}>{title}</Text> : null}
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        {[0.25, 0.5, 0.75].map((tick) => {
          const y = height - tick * (height - 20) - 10;
          return <Line key={tick} x1="0" y1={y} x2={width} y2={y} stroke={palette.border} strokeDasharray="4 4" />;
        })}
        <Line x1="0" y1={height - 10} x2={width} y2={height - 10} stroke={palette.border} />
        <Polyline
          points={polylinePoints}
          fill="none"
          stroke={color ?? palette.primary}
          strokeWidth="4"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </Svg>
      <View style={styles.axisLabels}>
        <Text style={[styles.axisText, { color: palette.textMuted }]}>{safePoints[0]?.date}</Text>
        <Text style={[styles.axisText, { color: palette.textMuted }]}>
          {Math.round(min)} - {Math.round(max)}
        </Text>
        <Text style={[styles.axisText, { color: palette.textMuted }]}>{safePoints[safePoints.length - 1]?.date}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 16,
    gap: 10
  },
  title: {
    fontSize: 18,
    fontWeight: "800"
  },
  axisLabels: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12
  },
  axisText: {
    fontSize: 11,
    fontWeight: "600"
  }
});
