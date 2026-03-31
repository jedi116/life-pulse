import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import { EmptyState } from "../../components/common/EmptyState";
import { ProgressBar } from "../../components/common/ProgressBar";
import { ProgressRing } from "../../components/common/ProgressRing";
import { ScreenShell } from "../../components/common/ScreenShell";
import { SegmentedControl } from "../../components/common/SegmentedControl";
import { SectionCard } from "../../components/common/SectionCard";
import { useAppTheme } from "../../hooks/useAppTheme";
import { useAppContext } from "../../contexts/AppContext";
import { computeScoreForPeriod } from "../../lib/scoring";
import { formatFullDate, getTodayKey } from "../../lib/dateUtils";
import { testIds } from "../../lib/testIds";
import type { DashboardStackParamList } from "../../types/navigation";

type Props = NativeStackScreenProps<DashboardStackParamList, "ModuleDetail">;

export function ModuleDetailScreen({ navigation, route }: Props) {
  const palette = useAppTheme();
  const { user, modules, entries, getRecentEntries } = useAppContext();
  const [cadence, setCadence] = useState<"daily" | "weekly">(user?.settings.defaultView ?? "daily");
  const module = modules.find((item) => item.id === route.params.moduleId);
  const parentNavigation = navigation.getParent<any>();

  if (!module || !user) {
    return (
      <ScreenShell title="Module detail">
        <EmptyState title="Module not found" description="This module may have been deleted or deactivated." />
      </ScreenShell>
    );
  }

  const score = computeScoreForPeriod(module, entries, getTodayKey(), cadence, user.settings.weekStartDay);
  const recentEntries = getRecentEntries(module.id, 7);

  return (
    <ScreenShell testID={testIds.screen.moduleDetail} title={module.name} subtitle={module.description}>
      <SectionCard style={{ borderLeftWidth: 6, borderLeftColor: module.color }}>
        <View style={styles.hero}>
          <View style={styles.heroCopy}>
            <Text style={styles.icon}>{module.icon}</Text>
            <Text style={[styles.heroTitle, { color: palette.text }]}>{module.name}</Text>
          </View>
          <ProgressRing value={score.score} color={module.color} size={126} strokeWidth={12} />
        </View>
        <SegmentedControl
          options={[
            { label: "Today", value: "daily" },
            { label: "This Week", value: "weekly" }
        ]}
        value={cadence}
        onChange={setCadence}
        testIDPrefix="seg.module_detail.cadence"
      />
      </SectionCard>

      <SectionCard>
        <Text style={[styles.sectionTitle, { color: palette.text }]}>Goal Progress</Text>
        {(score.breakdown ?? []).map((item) => (
          <View key={item.goalId} style={styles.goalRow}>
            <View style={styles.goalHeader}>
              <Text style={[styles.goalLabel, { color: palette.text }]}>{item.label}</Text>
              <Text style={[styles.goalValue, { color: palette.textMuted }]}>{Math.round(item.percentage)}%</Text>
            </View>
            <ProgressBar value={item.percentage} color={module.color} />
          </View>
        ))}
      </SectionCard>

      <SectionCard>
        <Text style={[styles.sectionTitle, { color: palette.text }]}>Recent Entries</Text>
        {recentEntries.length === 0 ? (
          <Text style={[styles.emptyText, { color: palette.textMuted }]}>No entries yet.</Text>
        ) : (
          recentEntries.map((entry) => (
            <View key={entry.id} style={styles.entryRow}>
              <Text style={[styles.entryDate, { color: palette.text }]}>{formatFullDate(entry.date)}</Text>
              <Text style={[styles.entryMeta, { color: palette.textMuted }]}>
                {entry.values.length} values · {entry.isComplete ? "Complete" : "In progress"}
              </Text>
            </View>
          ))
        )}
      </SectionCard>

      <View style={styles.actions}>
        <Pressable
          testID={testIds.moduleDetail.logToday}
          onPress={() =>
            parentNavigation?.navigate("LogTab", {
              screen: "Log",
              params: { moduleId: module.id, date: getTodayKey() }
            })
          }
          style={[styles.primaryButton, { backgroundColor: palette.primary }]}
        >
          <Text style={styles.primaryLabel}>Log Today</Text>
        </Pressable>
        <Pressable
          testID={testIds.moduleDetail.editModule}
          onPress={() =>
            parentNavigation?.navigate("SettingsTab", {
              screen: "ModuleEditor",
              params: { moduleId: module.id }
            })
          }
          style={[styles.secondaryButton, { borderColor: palette.border, backgroundColor: palette.card }]}
        >
          <Text style={[styles.secondaryLabel, { color: palette.text }]}>Edit Module</Text>
        </Pressable>
      </View>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  hero: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 16
  },
  heroCopy: {
    flex: 1,
    gap: 6
  },
  icon: {
    fontSize: 30
  },
  heroTitle: {
    fontSize: 28,
    lineHeight: 32,
    fontWeight: "900"
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "800"
  },
  goalRow: {
    gap: 8
  },
  goalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12
  },
  goalLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: "700"
  },
  goalValue: {
    fontSize: 13,
    fontWeight: "700"
  },
  emptyText: {
    fontSize: 14
  },
  entryRow: {
    gap: 4
  },
  entryDate: {
    fontSize: 14,
    fontWeight: "700"
  },
  entryMeta: {
    fontSize: 13
  },
  actions: {
    gap: 12
  },
  primaryButton: {
    borderRadius: 18,
    paddingVertical: 14,
    alignItems: "center"
  },
  primaryLabel: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800"
  },
  secondaryButton: {
    borderRadius: 18,
    borderWidth: 1,
    paddingVertical: 14,
    alignItems: "center"
  },
  secondaryLabel: {
    fontSize: 15,
    fontWeight: "800"
  }
});
