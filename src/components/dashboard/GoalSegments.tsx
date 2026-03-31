import React, { useEffect, useMemo, useRef } from "react";
import { Animated, StyleSheet, View } from "react-native";

import { useAppTheme } from "../../hooks/useAppTheme";
import { triggerNotificationHaptic } from "../../services/haptics";
import type { GoalBreakdown } from "../../types";

interface GoalSegmentsProps {
  breakdown: GoalBreakdown[];
}

export function GoalSegments({ breakdown }: GoalSegmentsProps) {
  const palette = useAppTheme();
  const previousCompletion = useRef<Record<string, boolean>>({});
  const segmentScales = useRef<Animated.Value[]>([]);
  const initialized = useRef(false);

  segmentScales.current = breakdown.map((_, index) => segmentScales.current[index] ?? new Animated.Value(1));

  const completionByGoal = useMemo(
    () =>
      Object.fromEntries(
        breakdown.map((goal) => [goal.goalId, goal.percentage >= 100])
      ),
    [breakdown]
  );

  useEffect(() => {
    if (!initialized.current) {
      previousCompletion.current = completionByGoal;
      initialized.current = true;
      return;
    }

    const newlyCompleted = breakdown.filter((goal) => completionByGoal[goal.goalId] && !previousCompletion.current[goal.goalId]);

    if (newlyCompleted.length > 0) {
      newlyCompleted.forEach((goal) => {
        const index = breakdown.findIndex((item) => item.goalId === goal.goalId);
        const scale = segmentScales.current[index];
        if (!scale) {
          return;
        }

        Animated.sequence([
          Animated.spring(scale, {
            toValue: 1.24,
            speed: 18,
            bounciness: 7,
            useNativeDriver: true
          }),
          Animated.spring(scale, {
            toValue: 1,
            speed: 18,
            bounciness: 7,
            useNativeDriver: true
          })
        ]).start();
      });

      void triggerNotificationHaptic("success");
    }

    previousCompletion.current = completionByGoal;
  }, [breakdown, completionByGoal]);

  if (breakdown.length === 0) {
    return <View style={[styles.emptyTrack, { backgroundColor: palette.scoreRingTrack }]} />;
  }

  return (
    <View style={styles.row}>
      {breakdown.map((goal, index) => {
        const backgroundColor =
          goal.percentage >= 100
            ? palette.success
            : goal.percentage > 0
              ? palette.warning
              : palette.scoreRingTrack;

        return (
          <Animated.View
            key={goal.goalId}
            style={{
              flex: 1,
              transform: [{ scaleY: segmentScales.current[index] ?? 1 }]
            }}
          >
            <View
              style={[
                styles.segment,
                {
                  backgroundColor,
                  borderColor: goal.percentage > 0 ? backgroundColor : palette.border
                }
              ]}
            />
          </Animated.View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: 4
  },
  segment: {
    flex: 1,
    height: 6,
    borderRadius: 999,
    borderWidth: 1
  },
  emptyTrack: {
    height: 6,
    borderRadius: 999
  }
});
