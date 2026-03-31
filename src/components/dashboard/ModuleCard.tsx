import React from "react";
import { ChevronRight } from "@tamagui/lucide-icons";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";

import { useAppTheme } from "../../hooks/useAppTheme";
import { usePressScale } from "../../hooks/usePressScale";
import { getModuleAccentColor, getModuleTintColor } from "../../lib/theme";
import { typography } from "../../lib/typography";
import { triggerImpactHaptic } from "../../services/haptics";
import { testIds } from "../../lib/testIds";
import type { DashboardModuleData } from "../../types";
import { ProgressRing } from "../common/ProgressRing";
import { ChoiceChip } from "../common/ChoiceChip";
import { GoalSegments } from "./GoalSegments";
import { StreakBadge } from "./StreakBadge";

interface ModuleCardProps {
  data: DashboardModuleData;
  onPress: () => void;
  onLogPress: () => void;
  onQuickLog: (fieldId: string, nextValue: boolean) => void;
}

export function ModuleCard({ data, onPress, onLogPress, onQuickLog }: ModuleCardProps) {
  const palette = useAppTheme();
  const { scaleStyle, onPressIn, onPressOut } = usePressScale(0.985);
  const accentColor = getModuleAccentColor(data.module.name, palette, data.module.color);
  const cardTint = getModuleTintColor(data.module.name, palette, data.module.color);

  return (
    <Animated.View style={scaleStyle}>
      <Pressable
        testID={testIds.dashboard.moduleCard(data.module)}
        onPress={() => {
          void triggerImpactHaptic("light");
          onPress();
        }}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        style={[
          styles.card,
          {
            backgroundColor: cardTint,
            borderColor: palette.border
          }
        ]}
      >
        <View style={[styles.accent, { backgroundColor: accentColor }]} />
        <View style={styles.content}>
          <View style={styles.topRow}>
            <View style={styles.header}>
              <Text style={styles.icon}>{data.module.icon}</Text>
              <View style={styles.titleWrap}>
                <Text style={[styles.title, { color: palette.text }]}>{data.module.name}</Text>
                <Text style={[styles.subtitle, { color: palette.textMuted }]}>
                  {data.goalsMetCount} of {data.goalsTotalCount || 0} goals in motion
                </Text>
              </View>
            </View>
            <ProgressRing value={data.score} color={accentColor} size={72} strokeWidth={8} />
          </View>

          <View style={styles.meta}>
            <StreakBadge streak={data.streak.currentStreak} />
            <Text style={[styles.requiredText, { color: palette.textMuted }]}>
              {data.requiredRemaining > 0 ? `${data.requiredRemaining} required field${data.requiredRemaining > 1 ? "s" : ""} left` : "Fully logged"}
            </Text>
          </View>

          <GoalSegments breakdown={data.goalBreakdown} />

          {data.quickLogFields.length > 0 ? (
            <View style={styles.quickRow}>
              {data.quickLogFields.map((field) => (
                <ChoiceChip
                  key={field.id}
                  label={field.label}
                  testID={testIds.dashboard.moduleQuickLog(data.module, field.id)}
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
            <Pressable
              testID={testIds.dashboard.moduleLogButton(data.module)}
              onPress={() => {
                void triggerImpactHaptic("light");
                onLogPress();
              }}
              style={[styles.logButton, { backgroundColor: accentColor }]}
            >
              <Text style={[styles.logLabel, { color: palette.textInverse }]}>Log</Text>
            </Pressable>
            <ChevronRight color={palette.textMuted} size={18} />
          </View>
        </View>
      </Pressable>
    </Animated.View>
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
    ...typography.cardTitle
  },
  subtitle: {
    ...typography.secondary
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
    ...typography.caption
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
    ...typography.button
  }
});
