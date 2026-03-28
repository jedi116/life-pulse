import React from "react";
import { TrendingDown, TrendingUp } from "@tamagui/lucide-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { useAppTheme } from "../../hooks/useAppTheme";
import { ProgressRing } from "../common/ProgressRing";

interface LifeScoreCardProps {
  score: number;
  trend: number;
  onPress?: () => void;
}

export function LifeScoreCard({ score, trend, onPress }: LifeScoreCardProps) {
  const palette = useAppTheme();
  const positive = trend >= 0;
  const accent = score >= 70 ? palette.success : score >= 40 ? palette.warning : palette.danger;

  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.card,
        {
          backgroundColor: palette.card,
          borderColor: palette.border
        }
      ]}
    >
      <View style={styles.left}>
        <Text style={[styles.eyebrow, { color: palette.textMuted }]}>Life Score</Text>
        <Text style={[styles.title, { color: palette.text }]}>How today is stacking up</Text>
        <View
          style={[
            styles.trend,
            {
              backgroundColor: positive ? palette.cardAlt : palette.badge
            }
          ]}
        >
          {positive ? <TrendingUp color={palette.success} size={16} /> : <TrendingDown color={palette.danger} size={16} />}
          <Text style={[styles.trendLabel, { color: positive ? palette.success : palette.danger }]}>
            {positive ? "Up" : "Down"} {Math.abs(Math.round(trend))} pts from yesterday
          </Text>
        </View>
      </View>
      <ProgressRing value={score} color={accent} size={120} strokeWidth={12} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 28,
    borderWidth: 1,
    padding: 18,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 16
  },
  left: {
    flex: 1,
    gap: 10
  },
  eyebrow: {
    fontSize: 13,
    fontWeight: "700",
    textTransform: "uppercase"
  },
  title: {
    fontSize: 24,
    lineHeight: 28,
    fontWeight: "800"
  },
  trend: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    alignSelf: "flex-start",
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8
  },
  trendLabel: {
    fontSize: 13,
    fontWeight: "700"
  }
});

