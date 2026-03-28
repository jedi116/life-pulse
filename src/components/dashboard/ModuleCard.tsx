import React from "react";
import { ChevronRight } from "@tamagui/lucide-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { useAppTheme } from "../../hooks/useAppTheme";
import type { DashboardModuleData } from "../../types";
import { ProgressBar } from "../common/ProgressBar";
import { ProgressRing } from "../common/ProgressRing";
import { ChoiceChip } from "../common/ChoiceChip";
import { StreakBadge } from "./StreakBadge";

interface ModuleCardProps {
  data: DashboardModuleData;
  onPress: () => void;
  onLogPress: () => void;
  onQuickLog: (fieldId: string, nextValue: boolean) => void;
}

export function ModuleCard({ data, onPress, onLogPress, onQuickLog }: ModuleCardProps) {
  const palette = useAppTheme();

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
      <View style={[styles.accent, { backgroundColor: data.module.color }]} />
      <View style={styles.content}>
        <View style={styles.topRow}>
          <View style={styles.header}>
            <Text style={styles.icon}>{data.module.icon}</Text>
            <View style={styles.titleWrap}>
              <Text style={[styles.title, { color: palette.text }]}>{data.module.name}</Text>
              <Text style={[styles.subtitle, { color: palette.textMuted }]}>
                {data.goalsMetCount}/{data.goalsTotalCount || 0} goals met
              </Text>
            </View>
          </View>
          <ProgressRing value={data.score} color={data.module.color} size={72} strokeWidth={8} />
        </View>

        <View style={styles.meta}>
          <StreakBadge streak={data.streak.currentStreak} />
          <Text style={[styles.requiredText, { color: palette.textMuted }]}>
            {data.requiredRemaining > 0 ? `${data.requiredRemaining} required field${data.requiredRemaining > 1 ? "s" : ""} left` : "Fully logged"}
          </Text>
        </View>

        <ProgressBar value={data.goalsTotalCount > 0 ? (data.goalsMetCount / data.goalsTotalCount) * 100 : 100} color={data.module.color} />

        {data.quickLogFields.length > 0 ? (
          <View style={styles.quickRow}>
            {data.quickLogFields.map((field) => (
              <ChoiceChip
                key={field.id}
                label={field.label}
                selected={Boolean(data.entry?.values.find((item) => item.fieldId === field.id)?.value)}
                onPress={() =>
                  onQuickLog(
                    field.id,
                    !Boolean(data.entry?.values.find((item) => item.fieldId === field.id)?.value)
                  )
                }
              />
            ))}
          </View>
        ) : null}

        <View style={styles.actions}>
          <Pressable onPress={onLogPress} style={[styles.logButton, { backgroundColor: palette.primary }]}>
            <Text style={styles.logLabel}>Log</Text>
          </Pressable>
          <ChevronRight color={palette.textMuted} size={18} />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 24,
    borderWidth: 1,
    flexDirection: "row",
    overflow: "hidden"
  },
  accent: {
    width: 8
  },
  content: {
    flex: 1,
    padding: 18,
    gap: 14
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 16
  },
  header: {
    flexDirection: "row",
    gap: 12,
    flex: 1
  },
  icon: {
    fontSize: 26
  },
  titleWrap: {
    flex: 1,
    gap: 4
  },
  title: {
    fontSize: 18,
    fontWeight: "800"
  },
  subtitle: {
    fontSize: 13
  },
  meta: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12
  },
  requiredText: {
    flex: 1,
    textAlign: "right",
    fontSize: 12,
    fontWeight: "600"
  },
  quickRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10
  },
  actions: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  },
  logButton: {
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 10
  },
  logLabel: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800"
  }
});

