import React, { useMemo } from "react";
import { Alert, Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import { ScreenShell } from "../../components/common/ScreenShell";
import { useAppContext } from "../../contexts/AppContext";
import { useAppTheme } from "../../hooks/useAppTheme";
import { typography } from "../../lib/typography";
import { testIds } from "../../lib/testIds";
import type { CoachStackParamList } from "../../types/navigation";

type Props = NativeStackScreenProps<CoachStackParamList, "GoalDetail">;

export function GoalDetailScreen({ route, navigation }: Props) {
  const palette = useAppTheme();
  const { width } = useWindowDimensions();
  const { goalId } = route.params;
  const { goals, modules, getGoalMilestones, updateGoal, createGoal, coachMemory } = useAppContext();
  const isCompactScreen = width < 390;
  const isVeryCompactScreen = width < 360;
  const goal = goals.find((item) => item.id === goalId) ?? null;
  const milestones = useMemo(() => (goal ? getGoalMilestones(goal.id) : []), [getGoalMilestones, goal]);
  const linkedModule = modules.find((module) => module.id === goal?.moduleId) ?? null;
  const latestIntervention = coachMemory?.recentInterventionTitles[0] ?? coachMemory?.latestPlanSummary ?? "The coach is still gathering signal for this goal.";

  if (!goal) {
    return (
      <ScreenShell testID={testIds.screen.goalDetail} title="Goal not found" subtitle="This goal may have been archived or removed.">
        <Pressable
          accessibilityRole="button"
          onPress={() => navigation.goBack()}
          style={[styles.primaryButton, { backgroundColor: palette.primary }]}
        >
          <Text style={[styles.primaryButtonLabel, { color: palette.textInverse }]}>Go back</Text>
        </Pressable>
      </ScreenShell>
    );
  }

  const handleMarkStatus = async (status: "active" | "achieved" | "paused") => {
    try {
      await updateGoal(goal.id, {
        status
      });
    } catch (error) {
      Alert.alert("Unable to update goal", error instanceof Error ? error.message : "Try again.");
    }
  };

  const handleMaintainMode = async () => {
    try {
      await updateGoal(goal.id, {
        status: "achieved"
      });
      await createGoal({
        title: `Maintain ${goal.title}`,
        lifeArea: goal.lifeArea,
        icon: goal.icon,
        type: "consistency",
        priority: goal.priority,
        moduleId: goal.moduleId,
        consistencyMetric: goal.targetMetric ?? goal.consistencyMetric,
        consistencyTarget: goal.consistencyTarget ?? 5,
        context: `Maintenance phase after ${goal.title}.`
      });
      Alert.alert("Maintenance mode started", "A follow-up consistency goal has been created for this area.");
    } catch (error) {
      Alert.alert("Unable to start maintenance mode", error instanceof Error ? error.message : "Try again.");
    }
  };

  const handleSetNextGoal = async () => {
    try {
      await createGoal({
        title: `Next after ${goal.title}`,
        lifeArea: goal.lifeArea,
        icon: goal.icon,
        type: "journey",
        priority: goal.priority + 1,
        moduleId: goal.moduleId,
        context: `Created as the next step after ${goal.title}.`
      });
      Alert.alert("Next goal created", "A follow-up goal was added. You can rename or refine it from the Coach tab.");
    } catch (error) {
      Alert.alert("Unable to create the next goal", error instanceof Error ? error.message : "Try again.");
    }
  };

  return (
    <ScreenShell
      testID={testIds.screen.goalDetail}
      title={goal.title}
      subtitle={`${goal.icon} ${goal.lifeArea.replace(/_/g, " ")} • priority ${goal.priority}`}
    >
      <View
        style={[
          styles.heroCard,
          isCompactScreen ? styles.heroCardCompact : null,
          { backgroundColor: palette.card, borderColor: palette.border }
        ]}
      >
        <View style={[styles.heroHeader, isVeryCompactScreen ? styles.heroHeaderCompact : null]}>
          <Text style={[styles.heroStatus, { color: palette.primaryText }]}>{goal.status.toUpperCase()}</Text>
          <Text style={[styles.heroPercent, { color: palette.text }]}>{Math.round(goal.progressPercent)}%</Text>
        </View>
        <View style={[styles.progressTrack, { backgroundColor: palette.border }]}>
          <View
            style={[
              styles.progressFill,
              {
                width: `${Math.max(6, Math.min(100, goal.progressPercent))}%`,
                backgroundColor: palette.primary
              }
            ]}
          />
        </View>
        <Text style={[styles.heroLabel, { color: palette.textMuted }]}>{goal.progressLabel ?? "Waiting for signal"}</Text>
        <View style={[styles.metaGrid, !isCompactScreen ? styles.metaGridWide : null]}>
          <View style={[styles.metaCard, !isCompactScreen ? styles.metaCardWide : null, { backgroundColor: palette.primarySubtle }]}>
            <Text style={[styles.metaEyebrow, { color: palette.primaryText }]}>Linked module</Text>
            <Text style={[styles.metaValue, { color: palette.text }]}>{linkedModule?.name ?? "Not linked yet"}</Text>
          </View>
          <View style={[styles.metaCard, !isCompactScreen ? styles.metaCardWide : null, { backgroundColor: palette.secondarySubtle }]}>
            <Text style={[styles.metaEyebrow, { color: palette.secondaryText }]}>Deadline</Text>
            <Text style={[styles.metaValue, { color: palette.text }]}>{goal.deadline ?? "Open-ended"}</Text>
          </View>
        </View>
      </View>

      <View style={[styles.panel, { backgroundColor: palette.card, borderColor: palette.border }]}>
        <Text style={[styles.sectionTitle, { color: palette.text }]}>Milestones</Text>
        {milestones.length === 0 ? (
          <Text style={[styles.panelBody, { color: palette.textMuted }]}>This goal does not have milestones yet.</Text>
        ) : (
          milestones.map((milestone) => (
            <View key={milestone.id} style={[styles.row, { borderColor: palette.border }]}>
              <Text style={[styles.rowTitle, { color: palette.text }]}>{milestone.title}</Text>
              <Text style={[styles.rowMeta, { color: milestone.achieved ? palette.primaryText : palette.textMuted }]}>
                {milestone.achieved ? "Achieved" : `Target ${milestone.targetValue}`}
              </Text>
            </View>
          ))
        )}
      </View>

      <View style={[styles.panel, { backgroundColor: palette.card, borderColor: palette.border }]}>
        <Text style={[styles.sectionTitle, { color: palette.text }]}>Coach note</Text>
        <Text style={[styles.panelBody, { color: palette.textMuted }]}>{latestIntervention}</Text>
      </View>

      <View style={[styles.actionStack, isCompactScreen ? styles.actionStackCompact : null]}>
        {goal.status !== "achieved" ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => void handleMarkStatus("achieved")}
            style={[styles.primaryButton, { backgroundColor: palette.primary }]}
          >
            <Text style={[styles.primaryButtonLabel, { color: palette.textInverse }]}>Mark achieved</Text>
          </Pressable>
        ) : null}

        {goal.status === "active" ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => void handleMarkStatus("paused")}
            style={[styles.secondaryButton, { borderColor: palette.border, backgroundColor: palette.surface }]}
          >
            <Text style={[styles.secondaryButtonLabel, { color: palette.text }]}>Pause goal</Text>
          </Pressable>
        ) : null}

        {goal.status === "paused" ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => void handleMarkStatus("active")}
            style={[styles.secondaryButton, { borderColor: palette.border, backgroundColor: palette.surface }]}
          >
            <Text style={[styles.secondaryButtonLabel, { color: palette.text }]}>Reactivate goal</Text>
          </Pressable>
        ) : null}

        {goal.type === "target" ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => void handleMaintainMode()}
            style={[styles.secondaryButton, { borderColor: palette.border, backgroundColor: palette.surface }]}
          >
            <Text style={[styles.secondaryButtonLabel, { color: palette.text }]}>Maintain after target</Text>
          </Pressable>
        ) : null}

        <Pressable
          accessibilityRole="button"
          onPress={() => void handleSetNextGoal()}
          style={[styles.secondaryButton, { borderColor: palette.border, backgroundColor: palette.surface }]}
        >
          <Text style={[styles.secondaryButtonLabel, { color: palette.text }]}>Set next goal</Text>
        </Pressable>
      </View>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  heroCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 18,
    gap: 14
  },
  heroCardCompact: {
    padding: 16,
    borderRadius: 22
  },
  heroHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  },
  heroHeaderCompact: {
    flexWrap: "wrap",
    alignItems: "flex-start",
    gap: 10
  },
  heroStatus: {
    ...typography.chip,
    letterSpacing: 0.8
  },
  heroPercent: {
    ...typography.heroNumber,
    fontSize: 34,
    lineHeight: 38
  },
  progressTrack: {
    height: 10,
    borderRadius: 999,
    overflow: "hidden"
  },
  progressFill: {
    height: "100%",
    borderRadius: 999
  },
  heroLabel: {
    ...typography.body
  },
  metaGrid: {
    gap: 10
  },
  metaGridWide: {
    flexDirection: "row"
  },
  metaCard: {
    borderRadius: 18,
    padding: 14,
    gap: 4
  },
  metaCardWide: {
    flex: 1
  },
  metaEyebrow: {
    ...typography.chip,
    textTransform: "uppercase",
    letterSpacing: 0.6
  },
  metaValue: {
    ...typography.bodyStrong
  },
  panel: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 16,
    gap: 12
  },
  sectionTitle: {
    ...typography.sectionTitle
  },
  panelBody: {
    ...typography.body
  },
  row: {
    borderTopWidth: 1,
    paddingTop: 12,
    gap: 4
  },
  rowTitle: {
    ...typography.bodyStrong
  },
  rowMeta: {
    ...typography.secondary
  },
  actionStack: {
    gap: 10
  },
  actionStackCompact: {
    gap: 12
  },
  primaryButton: {
    minHeight: 48,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16
  },
  primaryButtonLabel: {
    ...typography.button
  },
  secondaryButton: {
    minHeight: 48,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16
  },
  secondaryButtonLabel: {
    ...typography.button
  }
});
