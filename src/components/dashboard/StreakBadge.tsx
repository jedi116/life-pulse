import React from "react";
import { Flame } from "@tamagui/lucide-icons";
import { StyleSheet, Text, View } from "react-native";

import { useAppTheme } from "../../hooks/useAppTheme";

interface StreakBadgeProps {
  streak: number;
}

export function StreakBadge({ streak }: StreakBadgeProps) {
  const palette = useAppTheme();

  if (streak <= 0) {
    return null;
  }

  return (
    <View style={[styles.badge, { backgroundColor: palette.warning }]}>
      <Flame color="#FFFFFF" size={14} />
      <Text style={styles.label}>{streak} days</Text>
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
    paddingHorizontal: 10,
    paddingVertical: 6
  },
  label: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800"
  }
});

