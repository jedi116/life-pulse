import React, { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import { ChoiceChip } from "../../../components/common/ChoiceChip";
import { AppTextField } from "../../../components/common/TextField";
import { ScreenShell } from "../../../components/common/ScreenShell";
import { EmptyState } from "../../../components/common/EmptyState";
import { useModuleBuilder } from "../../../contexts/ModuleBuilderContext";
import { useAppTheme } from "../../../hooks/useAppTheme";
import { SUPPORTED_GOAL_OPERATORS } from "../../../lib/constants";
import { testIds } from "../../../lib/testIds";
import type { ModuleGoal } from "../../../types";
import type { ModuleBuilderStackParamList } from "../../../types/navigation";

type Props = NativeStackScreenProps<ModuleBuilderStackParamList, "ModuleBuilderGoals">;

function createGoalDraft(fieldId = ""): ModuleGoal {
  return {
    id: `goal_${Date.now()}`,
    fieldId,
    cadence: "daily",
    operator: "gte",
    target: 1
  };
}

export function ModuleBuilderGoalsScreen({ navigation }: Props) {
  const palette = useAppTheme();
  const { draft, addOrUpdateGoal, removeGoal } = useModuleBuilder();
  const firstFieldId = draft.fields[0]?.id ?? "";
  const [goalDraft, setGoalDraft] = useState<ModuleGoal>(createGoalDraft(firstFieldId));
  const selectedField = draft.fields.find((field) => field.id === goalDraft.fieldId) ?? draft.fields[0];
  const operators = selectedField ? SUPPORTED_GOAL_OPERATORS[selectedField.type] : [];

  const saveGoal = () => {
    if (!goalDraft.fieldId) {
      return;
    }

    addOrUpdateGoal(goalDraft);
    setGoalDraft(createGoalDraft(firstFieldId));
  };

  return (
    <ScreenShell testID={testIds.screen.moduleBuilderGoals} title="Step 3: Goals" subtitle="Define what success looks like daily or weekly.">
      {draft.fields.length === 0 ? (
        <EmptyState title="Add fields first" description="Goals attach to fields, so start by defining what the module tracks." />
      ) : (
        <>
          {draft.goals.map((goal) => (
            <Pressable
              key={goal.id}
              testID={testIds.builder.goals.existing(goal.id)}
              onPress={() => setGoalDraft(goal)}
              style={[styles.itemCard, { backgroundColor: palette.card, borderColor: palette.border }]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.itemTitle, { color: palette.text }]}>
                  {goal.label ?? draft.fields.find((field) => field.id === goal.fieldId)?.label ?? goal.fieldId}
                </Text>
                <Text style={[styles.itemMeta, { color: palette.textMuted }]}>
                  {goal.cadence} · {goal.operator} {goal.target}
                </Text>
              </View>
              <Pressable testID={testIds.builder.goals.remove(goal.id)} onPress={() => removeGoal(goal.id)}>
                <Text style={[styles.removeLabel, { color: palette.danger }]}>Remove</Text>
              </Pressable>
            </Pressable>
          ))}

          <View style={styles.chipWrap}>
            {draft.fields.map((field) => (
              <ChoiceChip
                key={field.id}
                label={field.label}
                testID={testIds.builder.goals.field(field.id)}
                selected={goalDraft.fieldId === field.id}
                onPress={() => setGoalDraft((current) => ({ ...current, fieldId: field.id, operator: "gte" }))}
              />
            ))}
          </View>

          <View style={styles.chipWrap}>
            {(["daily", "weekly"] as const).map((cadence) => (
              <ChoiceChip
                key={cadence}
                label={cadence}
                testID={testIds.builder.goals.cadence(cadence)}
                selected={goalDraft.cadence === cadence}
                onPress={() => setGoalDraft((current) => ({ ...current, cadence }))}
              />
            ))}
          </View>

          <View style={styles.chipWrap}>
            {operators.map((operator) => (
              <ChoiceChip
                key={operator}
                label={operator}
                testID={testIds.builder.goals.operator(operator)}
                selected={goalDraft.operator === operator}
                onPress={() => setGoalDraft((current) => ({ ...current, operator: operator as ModuleGoal["operator"] }))}
              />
            ))}
          </View>

          <AppTextField
            testID={testIds.builder.goals.target}
            label="Target"
            keyboardType="numeric"
            value={String(goalDraft.target)}
            onChangeText={(value) => setGoalDraft((current) => ({ ...current, target: Number(value || "0") }))}
          />
          {goalDraft.operator === "between" ? (
            <AppTextField
              testID={testIds.builder.goals.targetMax}
              label="Target Max"
              keyboardType="numeric"
              value={goalDraft.targetMax === undefined ? "" : String(goalDraft.targetMax)}
              onChangeText={(value) => setGoalDraft((current) => ({ ...current, targetMax: Number(value || "0") }))}
            />
          ) : null}
          <AppTextField
            testID={testIds.builder.goals.label}
            label="Label Override"
            value={goalDraft.label ?? ""}
            onChangeText={(value) => setGoalDraft((current) => ({ ...current, label: value }))}
          />

          <Pressable testID={testIds.builder.goals.save} onPress={saveGoal} style={[styles.secondaryButton, { borderColor: palette.border, backgroundColor: palette.card }]}>
            <Text style={[styles.secondaryLabel, { color: palette.text }]}>Save Goal</Text>
          </Pressable>
        </>
      )}

      <View style={styles.footerActions}>
        <Pressable testID={testIds.builder.goals.back} onPress={() => navigation.goBack()} style={[styles.secondaryButton, { borderColor: palette.border, backgroundColor: palette.card }]}>
          <Text style={[styles.secondaryLabel, { color: palette.text }]}>Back</Text>
        </Pressable>
        <Pressable testID={testIds.builder.goals.next} onPress={() => navigation.navigate("ModuleBuilderReminders")} style={[styles.primaryButton, { backgroundColor: palette.primary }]}>
          <Text style={styles.primaryLabel}>Next: Reminders</Text>
        </Pressable>
      </View>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  itemCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12
  },
  itemTitle: {
    fontSize: 15,
    fontWeight: "800"
  },
  itemMeta: {
    fontSize: 13
  },
  removeLabel: {
    fontSize: 13,
    fontWeight: "700"
  },
  chipWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10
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
  footerActions: {
    flexDirection: "row",
    gap: 12
  },
  primaryButton: {
    flex: 1,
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
