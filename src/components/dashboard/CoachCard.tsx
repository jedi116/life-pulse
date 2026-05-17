import React from "react";
import { ChevronRight } from "@tamagui/lucide-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";

import type { CoachFocusItem, CoachInsightTone, CoachSnapshot } from "../../coaching/contracts";
import { useAppTheme } from "../../hooks/useAppTheme";
import { typography } from "../../lib/typography";
import { testIds } from "../../lib/testIds";
import { SectionCard } from "../common/SectionCard";

interface CoachCardProps {
  snapshot: CoachSnapshot;
  onAction: (item: CoachFocusItem) => void;
}

function getPriorityColors(priority: CoachFocusItem["priority"], palette: ReturnType<typeof useAppTheme>) {
  switch (priority) {
    case "high":
      return {
        backgroundColor: palette.warningSubtle,
        borderColor: palette.warning,
        labelColor: palette.warning
      };
    case "medium":
      return {
        backgroundColor: palette.infoSubtle,
        borderColor: palette.info,
        labelColor: palette.info
      };
    default:
      return {
        backgroundColor: palette.successSubtle,
        borderColor: palette.success,
        labelColor: palette.success
      };
  }
}

function getInsightColors(tone: CoachInsightTone, palette: ReturnType<typeof useAppTheme>) {
  switch (tone) {
    case "attention":
      return {
        backgroundColor: palette.warningSubtle,
        borderColor: palette.warning,
        textColor: palette.warning
      };
    case "celebration":
      return {
        backgroundColor: palette.successSubtle,
        borderColor: palette.success,
        textColor: palette.success
      };
    default:
      return {
        backgroundColor: palette.primarySubtle,
        borderColor: palette.primary,
        textColor: palette.primary
      };
  }
}

export function CoachCard({ snapshot, onAction }: CoachCardProps) {
  const palette = useAppTheme();
  const insightColors = getInsightColors(snapshot.weeklyInsight.tone, palette);

  return (
    <SectionCard testID={testIds.dashboard.coachCard} style={{ ...styles.card, backgroundColor: palette.cardAlt }}>
      <View style={styles.header}>
        <View style={[styles.badge, { backgroundColor: palette.primarySubtle, borderColor: palette.primary }]}>
          <Text style={[styles.badgeLabel, { color: palette.primary }]}>AI coach</Text>
        </View>
        <Text style={[styles.headerNote, { color: palette.textMuted }]}>Daily pulse</Text>
      </View>

      <View style={styles.hero}>
        <Text style={[styles.headline, { color: palette.text }]}>{snapshot.headline}</Text>
        <Text style={[styles.summary, { color: palette.textMuted }]}>{snapshot.summary}</Text>
      </View>

      <View style={styles.focusSection}>
        <Text style={[styles.sectionLabel, { color: palette.textMuted }]}>Today's focus</Text>
        {snapshot.focusItems.map((item) => {
          const priorityColors = getPriorityColors(item.priority, palette);

          return (
            <Pressable
              key={item.id}
              testID={testIds.dashboard.coachFocusItem(item.moduleName)}
              accessibilityRole="button"
              onPress={() => onAction(item)}
              style={[
                styles.focusCard,
                {
                  backgroundColor: priorityColors.backgroundColor,
                  borderColor: priorityColors.borderColor
                }
              ]}
            >
              <View style={styles.focusMain}>
                <View style={styles.focusTitleRow}>
                  <Text style={styles.focusIcon}>{item.moduleIcon}</Text>
                  <View style={styles.focusCopy}>
                    <Text style={[styles.focusTitle, { color: palette.text }]}>{item.title}</Text>
                    <Text style={[styles.focusReason, { color: palette.textMuted }]}>{item.reason}</Text>
                  </View>
                </View>
                <View style={styles.focusMetaRow}>
                  <Text style={[styles.progressLabel, { color: priorityColors.labelColor }]}>{item.progressLabel}</Text>
                  <View style={styles.actionWrap}>
                    <Text style={[styles.actionLabel, { color: palette.text }]}>{item.actionLabel}</Text>
                    <ChevronRight color={palette.textMuted} size={16} />
                  </View>
                </View>
              </View>
            </Pressable>
          );
        })}
      </View>

      <View
        style={[
          styles.insightCard,
          {
            backgroundColor: insightColors.backgroundColor,
            borderColor: insightColors.borderColor
          }
        ]}
      >
        <Text style={[styles.insightTitle, { color: insightColors.textColor }]}>{snapshot.weeklyInsight.title}</Text>
        <Text style={[styles.insightSummary, { color: palette.text }]}>{snapshot.weeklyInsight.summary}</Text>
      </View>
    </SectionCard>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 18
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12
  },
  badge: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6
  },
  badgeLabel: {
    ...typography.chip,
    textTransform: "uppercase"
  },
  headerNote: {
    ...typography.caption
  },
  hero: {
    gap: 8
  },
  headline: {
    ...typography.sectionTitle
  },
  summary: {
    ...typography.body
  },
  focusSection: {
    gap: 10
  },
  sectionLabel: {
    ...typography.chip,
    textTransform: "uppercase"
  },
  focusCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14
  },
  focusMain: {
    gap: 10
  },
  focusTitleRow: {
    flexDirection: "row",
    gap: 10
  },
  focusIcon: {
    fontSize: 22,
    lineHeight: 24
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
  focusMetaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12
  },
  progressLabel: {
    ...typography.secondaryStrong,
    flex: 1
  },
  actionWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2
  },
  actionLabel: {
    ...typography.secondaryStrong
  },
  insightCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    gap: 6
  },
  insightTitle: {
    ...typography.bodyStrong
  },
  insightSummary: {
    ...typography.secondary
  }
});
