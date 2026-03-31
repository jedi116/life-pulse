import React from "react";
import { Pressable, StyleSheet, Text } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import { ScreenShell } from "../../../components/common/ScreenShell";
import { SectionCard } from "../../../components/common/SectionCard";
import { useModuleBuilder } from "../../../contexts/ModuleBuilderContext";
import { useAppTheme } from "../../../hooks/useAppTheme";
import { testIds } from "../../../lib/testIds";
import type { ModuleBuilderStackParamList } from "../../../types/navigation";

type Props = NativeStackScreenProps<ModuleBuilderStackParamList, "ModuleBuilderReview">;

export function ModuleBuilderReviewScreen({ navigation }: Props) {
  const palette = useAppTheme();
  const { draft, saveDraft } = useModuleBuilder();

  return (
    <ScreenShell testID={testIds.screen.moduleBuilderReview} title="Step 5: Review" subtitle="Take one last look before saving the module into your system.">
      <SectionCard style={{ borderLeftWidth: 6, borderLeftColor: draft.color }}>
        <Text style={[styles.title, { color: palette.text }]}>
          {draft.icon} {draft.name || "Untitled Module"}
        </Text>
        <Text style={[styles.description, { color: palette.textMuted }]}>{draft.description || "No description yet."}</Text>
        <Text style={[styles.meta, { color: palette.textMuted }]}>Weight {draft.weight}</Text>
      </SectionCard>

      <SectionCard>
        <Text style={[styles.sectionTitle, { color: palette.text }]}>Fields</Text>
        {draft.fields.map((field) => (
          <Text key={field.id} style={[styles.lineItem, { color: palette.textMuted }]}>
            {field.label} · {field.type}
          </Text>
        ))}
      </SectionCard>

      <SectionCard>
        <Text style={[styles.sectionTitle, { color: palette.text }]}>Goals</Text>
        {draft.goals.length === 0 ? (
          <Text style={[styles.lineItem, { color: palette.textMuted }]}>No goals configured.</Text>
        ) : (
          draft.goals.map((goal) => (
            <Text key={goal.id} style={[styles.lineItem, { color: palette.textMuted }]}>
              {goal.label ?? goal.fieldId} · {goal.cadence} · {goal.operator} {goal.target}
            </Text>
          ))
        )}
      </SectionCard>

      <SectionCard>
        <Text style={[styles.sectionTitle, { color: palette.text }]}>Reminders</Text>
        {draft.reminders.length === 0 ? (
          <Text style={[styles.lineItem, { color: palette.textMuted }]}>No reminders configured.</Text>
        ) : (
          draft.reminders.map((reminder) => (
            <Text key={reminder.id} style={[styles.lineItem, { color: palette.textMuted }]}>
              {reminder.time} · {reminder.message}
            </Text>
          ))
        )}
      </SectionCard>

      <Pressable testID={testIds.builder.review.back} onPress={() => navigation.goBack()} style={[styles.secondaryButton, { borderColor: palette.border, backgroundColor: palette.card }]}>
        <Text style={[styles.secondaryLabel, { color: palette.text }]}>Back</Text>
      </Pressable>

      <Pressable
        testID={testIds.builder.review.save}
        onPress={async () => {
          await saveDraft();
          navigation.getParent()?.goBack();
        }}
        style={[styles.primaryButton, { backgroundColor: palette.primary }]}
      >
        <Text style={styles.primaryLabel}>Save Module</Text>
      </Pressable>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  title: {
    fontSize: 22,
    fontWeight: "900"
  },
  description: {
    fontSize: 14,
    lineHeight: 20
  },
  meta: {
    fontSize: 13,
    fontWeight: "700"
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "800"
  },
  lineItem: {
    fontSize: 14,
    lineHeight: 22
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
  }
});
