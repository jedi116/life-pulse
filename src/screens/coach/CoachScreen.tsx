import React, { useMemo, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import { AppTextField } from "../../components/common/TextField";
import { ScreenShell } from "../../components/common/ScreenShell";
import { useAppContext } from "../../contexts/AppContext";
import { useAppTheme } from "../../hooks/useAppTheme";
import { useRefreshFeedback } from "../../hooks/useRefreshFeedback";
import { formatHeaderDate, getTodayKey } from "../../lib/dateUtils";
import { testIds } from "../../lib/testIds";
import { typography } from "../../lib/typography";
import type { CoachStackParamList } from "../../types/navigation";

type Props = NativeStackScreenProps<CoachStackParamList, "Coach">;

export function CoachScreen({ navigation }: Props) {
  const palette = useAppTheme();
  const { width } = useWindowDimensions();
  const {
    goals,
    coachMessages,
    coachPlanDrafts,
    coachProposals,
    getCoachSnapshot,
    getWeeklyRetro,
    sendCoachMessage,
    applyCoachProposal,
    rejectCoachProposal,
    acceptPlanDraft,
    refreshDailyPulse,
    refreshWeeklyRetro,
    isOnline
  } = useAppContext();
  const [draft, setDraft] = useState("");
  const todayKey = getTodayKey();
  const isCompactScreen = width < 390;
  const isVeryCompactScreen = width < 360;
  const goalCardWidth = Math.min(Math.max(width - (isVeryCompactScreen ? 40 : 56), 220), 280);
  const dailyPulse = getCoachSnapshot(todayKey);
  const weeklyRetro = getWeeklyRetro(todayKey);
  const activeGoals = useMemo(
    () => goals.filter((goal) => goal.status === "active").sort((left, right) => left.priority - right.priority),
    [goals]
  );
  const goalIdByModule = useMemo(
    () =>
      new Map(
        goals
          .filter((goal) => Boolean(goal.moduleId))
          .map((goal) => [goal.moduleId as string, goal.id])
      ),
    [goals]
  );
  const pendingProposals = useMemo(
    () => coachProposals.filter((proposal) => proposal.status === "pending"),
    [coachProposals]
  );
  const openPlanDraft = useMemo(
    () => coachPlanDrafts.find((plan) => plan.status === "draft") ?? null,
    [coachPlanDrafts]
  );
  const { refreshing, onRefresh } = useRefreshFeedback(async () => {
    await Promise.all([
      refreshDailyPulse(todayKey, true),
      refreshWeeklyRetro(todayKey, true)
    ]);
  });
  const canSendMessage = isOnline && draft.trim().length > 0;

  const handleSend = async () => {
    const message = draft.trim();
    if (!message) {
      return;
    }

    try {
      await sendCoachMessage(message, todayKey);
      setDraft("");
    } catch (error) {
      Alert.alert("Coach unavailable", error instanceof Error ? error.message : "Try again in a moment.");
    }
  };

  return (
    <ScreenShell
      testID={testIds.screen.coach}
      title="Coach"
      subtitle={formatHeaderDate(todayKey)}
      refreshing={refreshing}
      onRefresh={onRefresh}
      refreshLabel="Refreshing coach context"
      footer={
        <View
          style={[
            styles.composerCard,
            isCompactScreen ? styles.compactCard : null,
            { backgroundColor: palette.card, borderColor: palette.border }
          ]}
        >
          <AppTextField
            label={isOnline ? "Ask the coach" : "Coach is offline"}
            value={draft}
            onChangeText={setDraft}
            editable={isOnline}
            multiline
            numberOfLines={3}
            hint={
              isOnline
                ? "Try: Help me tighten my top goal this week."
                : "Cached guidance still works, but new coach messages need a connection."
            }
            style={[styles.composerInput, isCompactScreen ? styles.composerInputCompact : null]}
          />
          <Pressable
            accessibilityRole="button"
            onPress={() => void handleSend()}
            disabled={!canSendMessage}
            style={[
              styles.primaryButton,
              styles.fullWidthButton,
              {
                backgroundColor: canSendMessage ? palette.primary : palette.border
              }
            ]}
          >
            <Text style={[styles.primaryButtonLabel, { color: canSendMessage ? palette.textInverse : palette.textMuted }]}>
              Send to coach
            </Text>
          </Pressable>
        </View>
      }
    >
      {openPlanDraft ? (
        <View style={[styles.panel, { backgroundColor: palette.card, borderColor: palette.border }]}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionCopy}>
              <Text style={[styles.sectionEyebrow, { color: palette.primaryText }]}>Plan draft</Text>
              <Text style={[styles.sectionTitle, { color: palette.text }]}>{openPlanDraft.title}</Text>
            </View>
          </View>
          <Text style={[styles.panelBody, { color: palette.textMuted }]}>{openPlanDraft.summary}</Text>
          {openPlanDraft.modules.slice(0, 3).map((planModule) => (
            <View
              key={`${openPlanDraft.id}_${planModule.goalTitle}`}
              style={[styles.planRow, { borderColor: palette.border }]}
            >
              <Text style={[styles.planTitle, { color: palette.text }]}>{planModule.goalTitle}</Text>
              <Text style={[styles.planMeta, { color: palette.textMuted }]}>{planModule.reminderSummary.join(" • ")}</Text>
            </View>
          ))}
          <Pressable
            accessibilityRole="button"
            onPress={() => void acceptPlanDraft(openPlanDraft.id)}
            style={[styles.primaryButton, { backgroundColor: palette.primary }]}
          >
            <Text style={[styles.primaryButtonLabel, { color: palette.textInverse }]}>Accept this plan</Text>
          </Pressable>
        </View>
      ) : null}

      <View style={styles.sectionBlock}>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionCopy}>
            <Text style={[styles.sectionEyebrow, { color: palette.secondaryText }]}>Active goals</Text>
            <Text style={[styles.sectionTitle, { color: palette.text }]}>What you are building</Text>
          </View>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[styles.goalRail, isCompactScreen ? styles.goalRailCompact : null]}
        >
          {activeGoals.map((goal) => (
            <Pressable
              key={goal.id}
              accessibilityRole="button"
              onPress={() => navigation.navigate("GoalDetail", { goalId: goal.id })}
              style={[
                styles.goalCard,
                isCompactScreen ? styles.goalCardCompact : null,
                {
                  width: goalCardWidth,
                  backgroundColor: palette.card,
                  borderColor: palette.border
                }
              ]}
            >
              <Text style={[styles.goalIcon, { color: palette.text }]}>{goal.icon}</Text>
              <Text style={[styles.goalTitle, { color: palette.text }]} numberOfLines={2}>{goal.title}</Text>
              <Text style={[styles.goalMeta, { color: palette.textMuted }]} numberOfLines={2}>
                {goal.progressLabel ?? `${Math.round(goal.progressPercent)}% moving`}
              </Text>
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
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {pendingProposals.length > 0 ? (
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionCopy}>
              <Text style={[styles.sectionEyebrow, { color: palette.secondaryText }]}>Pending approvals</Text>
              <Text style={[styles.sectionTitle, { color: palette.text }]}>Changes waiting on you</Text>
            </View>
          </View>
          {pendingProposals.map((proposal) => (
            <View key={proposal.id} style={[styles.panel, { backgroundColor: palette.card, borderColor: palette.border }]}>
              <Text style={[styles.panelTitle, { color: palette.text }]}>{proposal.title}</Text>
              <Text style={[styles.panelBody, { color: palette.textMuted }]}>{proposal.summary}</Text>
              <View style={[styles.actionRow, isCompactScreen ? styles.actionRowCompact : null]}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => void rejectCoachProposal(proposal.id)}
                  style={[
                    styles.secondaryButton,
                    isCompactScreen ? styles.fullWidthButton : styles.actionButtonWide,
                    { borderColor: palette.border, backgroundColor: palette.surface }
                  ]}
                >
                  <Text style={[styles.secondaryButtonLabel, { color: palette.text }]}>Not now</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => void applyCoachProposal(proposal.id)}
                  style={[
                    styles.primaryButton,
                    isCompactScreen ? styles.fullWidthButton : styles.actionButtonWide,
                    { backgroundColor: palette.primary }
                  ]}
                >
                  <Text style={[styles.primaryButtonLabel, { color: palette.textInverse }]}>Approve</Text>
                </Pressable>
              </View>
            </View>
          ))}
        </View>
      ) : null}

      <View style={[styles.panel, { backgroundColor: palette.card, borderColor: palette.border }]}>
        <Text style={[styles.sectionEyebrow, { color: palette.primaryText }]}>Today&apos;s pulse</Text>
        <Text style={[styles.panelTitle, { color: palette.text }]}>{dailyPulse.headline}</Text>
        <Text style={[styles.panelBody, { color: palette.textMuted }]}>{dailyPulse.summary}</Text>
        {dailyPulse.focusItems.map((item) => (
          <Pressable
            key={item.id}
            accessibilityRole="button"
            onPress={() => {
              const goalId =
                item.action.goalId ??
                goalIdByModule.get(item.moduleId) ??
                activeGoals[0]?.id ??
                goals[0]?.id;

              if (!goalId) {
                return;
              }

              navigation.navigate("GoalDetail", { goalId });
            }}
            disabled={goals.length === 0}
            style={[styles.focusRow, isCompactScreen ? styles.focusRowCompact : null, { borderColor: palette.border }]}
          >
            <View style={styles.focusCopy}>
              <Text style={[styles.focusTitle, { color: palette.text }]}>{item.title}</Text>
              <Text style={[styles.focusReason, { color: palette.textMuted }]}>{item.reason}</Text>
            </View>
            <Text style={[styles.focusLabel, isCompactScreen ? styles.focusLabelCompact : null, { color: palette.primaryText }]}>
              {item.actionLabel}
            </Text>
          </Pressable>
        ))}
      </View>

      <View style={[styles.panel, { backgroundColor: palette.card, borderColor: palette.border }]}>
        <Text style={[styles.sectionEyebrow, { color: palette.secondaryText }]}>Weekly retro</Text>
        <Text style={[styles.panelTitle, { color: palette.text }]}>{weeklyRetro.headline}</Text>
        <Text style={[styles.panelBody, { color: palette.textMuted }]}>{weeklyRetro.summary}</Text>
        {weeklyRetro.goalSummaries.map((summary) => (
          <View key={`${summary.goalId ?? summary.title}`} style={[styles.retroRow, { borderColor: palette.border }]}>
            <Text style={[styles.retroTitle, { color: palette.text }]}>{summary.title}</Text>
            <Text style={[styles.retroMeta, { color: palette.primaryText }]}>{summary.progressLabel}</Text>
            <Text style={[styles.retroBody, { color: palette.textMuted }]}>{summary.summary}</Text>
          </View>
        ))}
        <View style={[styles.callout, { backgroundColor: palette.primarySubtle }]}>
          <Text style={[styles.calloutTitle, { color: palette.text }]}>{weeklyRetro.nextFocusTitle}</Text>
          <Text style={[styles.calloutBody, { color: palette.textMuted }]}>{weeklyRetro.nextFocusSummary}</Text>
        </View>
      </View>

      <View style={styles.sectionBlock}>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionCopy}>
            <Text style={[styles.sectionEyebrow, { color: palette.secondaryText }]}>Thread</Text>
            <Text style={[styles.sectionTitle, { color: palette.text }]}>Coach conversation</Text>
          </View>
        </View>
        {coachMessages.length === 0 ? (
          <View style={[styles.panel, { backgroundColor: palette.card, borderColor: palette.border }]}>
            <Text style={[styles.panelTitle, { color: palette.text }]}>No thread yet</Text>
            <Text style={[styles.panelBody, { color: palette.textMuted }]}>
              Start with a direct request like “Help me reset my top goal for this week.”
            </Text>
          </View>
        ) : (
          coachMessages.map((message) => (
            <View
              key={message.id}
              style={[
                styles.messageBubble,
                message.role === "assistant"
                  ? { backgroundColor: palette.card, borderColor: palette.border, alignSelf: "stretch" }
                  : { backgroundColor: palette.primarySubtle, borderColor: palette.primarySubtle, alignSelf: "stretch" }
              ]}
            >
              <Text style={[styles.messageRole, { color: message.role === "assistant" ? palette.primaryText : palette.secondaryText }]}>
                {message.role === "assistant" ? "Coach" : "You"}
              </Text>
              <Text style={[styles.messageBody, { color: palette.text }]}>{message.body}</Text>
            </View>
          ))
        )}
      </View>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  composerCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 16,
    gap: 12
  },
  compactCard: {
    padding: 14,
    borderRadius: 20
  },
  composerInput: {
    minHeight: 72,
    textAlignVertical: "top"
  },
  composerInputCompact: {
    minHeight: 92
  },
  sectionBlock: {
    gap: 12
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 12
  },
  sectionCopy: {
    gap: 2,
    flex: 1
  },
  sectionEyebrow: {
    ...typography.chip,
    textTransform: "uppercase",
    letterSpacing: 0.6
  },
  sectionTitle: {
    ...typography.sectionTitle
  },
  goalRail: {
    gap: 12,
    paddingRight: 4
  },
  goalRailCompact: {
    paddingRight: 12
  },
  goalCard: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 16,
    gap: 10
  },
  goalCardCompact: {
    padding: 14,
    borderRadius: 20
  },
  goalIcon: {
    fontSize: 20
  },
  goalTitle: {
    ...typography.cardTitle
  },
  goalMeta: {
    ...typography.secondary,
    minHeight: 36
  },
  progressTrack: {
    height: 8,
    borderRadius: 999,
    overflow: "hidden"
  },
  progressFill: {
    height: "100%",
    borderRadius: 999
  },
  panel: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 16,
    gap: 12
  },
  panelTitle: {
    ...typography.cardTitle
  },
  panelBody: {
    ...typography.body
  },
  planRow: {
    borderTopWidth: 1,
    paddingTop: 12,
    gap: 4
  },
  planTitle: {
    ...typography.bodyStrong
  },
  planMeta: {
    ...typography.secondary
  },
  actionRow: {
    flexDirection: "row",
    gap: 12
  },
  actionRowCompact: {
    flexDirection: "column"
  },
  primaryButton: {
    minHeight: 46,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16
  },
  actionButtonWide: {
    flex: 1
  },
  fullWidthButton: {
    width: "100%"
  },
  primaryButtonLabel: {
    ...typography.button
  },
  secondaryButton: {
    minHeight: 46,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16
  },
  secondaryButtonLabel: {
    ...typography.button
  },
  focusRow: {
    borderTopWidth: 1,
    paddingTop: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12
  },
  focusRowCompact: {
    alignItems: "flex-start"
  },
  focusCopy: {
    flex: 1,
    gap: 4
  },
  focusTitle: {
    ...typography.bodyStrong
  },
  focusReason: {
    ...typography.secondary
  },
  focusLabel: {
    ...typography.secondaryStrong,
    textAlign: "right"
  },
  focusLabelCompact: {
    width: "100%",
    textAlign: "left"
  },
  retroRow: {
    borderTopWidth: 1,
    paddingTop: 12,
    gap: 4
  },
  retroTitle: {
    ...typography.bodyStrong
  },
  retroMeta: {
    ...typography.caption
  },
  retroBody: {
    ...typography.secondary
  },
  callout: {
    borderRadius: 18,
    padding: 14,
    gap: 4
  },
  calloutTitle: {
    ...typography.bodyStrong
  },
  calloutBody: {
    ...typography.secondary
  },
  messageBubble: {
    borderWidth: 1,
    borderRadius: 20,
    padding: 14,
    gap: 6
  },
  messageRole: {
    ...typography.chip,
    textTransform: "uppercase",
    letterSpacing: 0.6
  },
  messageBody: {
    ...typography.body
  }
});
