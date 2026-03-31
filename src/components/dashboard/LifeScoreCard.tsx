import React from "react";
import { TrendingDown, TrendingUp } from "@tamagui/lucide-icons";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";

import { useAppTheme } from "../../hooks/useAppTheme";
import { usePressScale } from "../../hooks/usePressScale";
import { typography } from "../../lib/typography";
import { testIds } from "../../lib/testIds";
import { ProgressRing } from "../common/ProgressRing";

interface LifeScoreCardProps {
  score: number;
  trend: number;
  completedCount: number;
  remainingCount: number;
  onPress?: () => void;
}

export function LifeScoreCard({ score, trend, completedCount, remainingCount, onPress }: LifeScoreCardProps) {
  const palette = useAppTheme();
  const { scaleStyle, onPressIn, onPressOut } = usePressScale(0.985);
  const positive = trend >= 0;
  const accent = score >= 70 ? palette.success : score >= 40 ? palette.warning : palette.danger;

  return (
    <Animated.View style={scaleStyle}>
      <Pressable
        testID={testIds.dashboard.lifeScore}
        onPress={onPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        style={[
          styles.card,
          {
            backgroundColor: palette.card,
            borderColor: palette.border
          }
        ]}
      >
        <Text style={[styles.eyebrow, { color: palette.textMuted }]}>life score</Text>
        <ProgressRing value={score} color={accent} size={136} strokeWidth={14} label={String(Math.round(score))} secondaryLabel="%" />
        <Text style={[styles.title, { color: palette.text }]}>
          {completedCount} done - {remainingCount} more to go
        </Text>
        <View
          style={[
            styles.trend,
            {
              backgroundColor: positive ? palette.successSubtle : palette.warningSubtle,
              borderColor: positive ? palette.success : palette.warning
            }
          ]}
        >
          {positive ? <TrendingUp color={palette.success} size={16} /> : <TrendingDown color={palette.warning} size={16} />}
          <Text style={[styles.trendLabel, { color: positive ? palette.success : palette.warning }]}>
            {positive ? "Momentum +" : "Refocus"} {Math.abs(Math.round(trend))} pts from yesterday
          </Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 28,
    borderWidth: 1,
    padding: 20,
    alignItems: "center",
    gap: 12
  },
  eyebrow: {
    ...typography.chip,
    textTransform: "uppercase"
  },
  title: {
    ...typography.sectionTitle,
    textAlign: "center"
  },
  trend: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    alignSelf: "flex-start",
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8
  },
  trendLabel: {
    ...typography.secondaryStrong
  }
});
