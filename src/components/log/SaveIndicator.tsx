import React from "react";
import { CloudOff, LoaderCircle, Check } from "@tamagui/lucide-icons";
import { StyleSheet, Text, View } from "react-native";

import { useAppTheme } from "../../hooks/useAppTheme";
import { testIds } from "../../lib/testIds";
import type { SaveState } from "../../types";

interface SaveIndicatorProps {
  state: SaveState;
}

export function SaveIndicator({ state }: SaveIndicatorProps) {
  const palette = useAppTheme();

  if (state === "idle") {
    return null;
  }

  const icon =
    state === "offline" ? (
      <CloudOff color={palette.warning} size={16} />
    ) : state === "saving" ? (
      <LoaderCircle color={palette.primary} size={16} />
    ) : (
      <Check color={palette.success} size={16} />
    );

  const label =
    state === "offline" ? "Offline — will sync later" : state === "saving" ? "Saving..." : "Saved";

  return (
    <View testID={testIds.log.saveIndicator} style={[styles.container, { backgroundColor: palette.card, borderColor: palette.border }]}>
      {icon}
      <Text style={[styles.label, { color: palette.text }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    alignSelf: "flex-start"
  },
  label: {
    fontSize: 13,
    fontWeight: "700"
  }
});
