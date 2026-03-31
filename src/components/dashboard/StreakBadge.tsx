import React from "react";
import { Flame } from "@tamagui/lucide-icons";
import { StyleSheet, Text, View } from "react-native";

import { useAppTheme } from "../../hooks/useAppTheme";
import { typography } from "../../lib/typography";

interface StreakBadgeProps {
  streak: number;
}

export function StreakBadge({ streak }: StreakBadgeProps) {
  const palette = useAppTheme();

  if (streak <= 0) {
    return null;
  }

  return (
    <View style={[styles.badge, { backgroundColor: palette.warningSubtle, borderColor: palette.warning }]}>
      <Flame color={palette.streak} size={14} />
      <Text style={[styles.label, { color: palette.streak }]}>{streak} days</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6
  },
  label: {
    ...typography.caption
  }
});
