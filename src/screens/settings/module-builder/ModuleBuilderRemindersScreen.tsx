import React, { useState } from "react";
import { Pressable, StyleSheet, Switch, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import { ChoiceChip } from "../../../components/common/ChoiceChip";
import { AppTextField } from "../../../components/common/TextField";
import { ScreenShell } from "../../../components/common/ScreenShell";
import { useModuleBuilder } from "../../../contexts/ModuleBuilderContext";
import { useAppTheme } from "../../../hooks/useAppTheme";
import { testIds } from "../../../lib/testIds";
import type { ReminderConfig } from "../../../types";
import type { ModuleBuilderStackParamList } from "../../../types/navigation";

type Props = NativeStackScreenProps<ModuleBuilderStackParamList, "ModuleBuilderReminders">;

const dayLabels = [
  { label: "Sun", value: 0 },
  { label: "Mon", value: 1 },
  { label: "Tue", value: 2 },
  { label: "Wed", value: 3 },
  { label: "Thu", value: 4 },
  { label: "Fri", value: 5 },
  { label: "Sat", value: 6 }
] as const;

function createReminderDraft(moduleName: string): ReminderConfig {
  return {
    id: `reminder_${Date.now()}`,
    time: "07:00",
    days: [],
    message: `Time to log ${moduleName || "this module"}`,
    enabled: true
  };
}

export function ModuleBuilderRemindersScreen({ navigation }: Props) {
  const palette = useAppTheme();
  const { draft, addOrUpdateReminder, removeReminder } = useModuleBuilder();
  const [reminderDraft, setReminderDraft] = useState<ReminderConfig>(createReminderDraft(draft.name));

  const saveReminder = () => {
    addOrUpdateReminder(reminderDraft);
    setReminderDraft(createReminderDraft(draft.name));
  };

  return (
    <ScreenShell testID={testIds.screen.moduleBuilderReminders} title="Step 4: Reminders" subtitle="Give each module a rhythm so it nudges you when it matters.">
      {draft.reminders.map((reminder) => (
        <Pressable
          key={reminder.id}
          testID={testIds.builder.reminders.existing(reminder.id)}
          onPress={() => setReminderDraft(reminder)}
          style={[styles.itemCard, { backgroundColor: palette.card, borderColor: palette.border }]}
        >
          <View style={{ flex: 1 }}>
            <Text style={[styles.itemTitle, { color: palette.text }]}>
              {reminder.time} · {reminder.days.length === 0 ? "Every day" : `${reminder.days.length} days`}
            </Text>
            <Text style={[styles.itemMeta, { color: palette.textMuted }]}>{reminder.message}</Text>
          </View>
          <Pressable testID={testIds.builder.reminders.remove(reminder.id)} onPress={() => removeReminder(reminder.id)}>
            <Text style={[styles.removeLabel, { color: palette.danger }]}>Remove</Text>
          </Pressable>
        </Pressable>
      ))}

      <AppTextField
        testID={testIds.builder.reminders.time}
        label="Time (HH:mm)"
        value={reminderDraft.time}
        onChangeText={(value) => setReminderDraft((current) => ({ ...current, time: value }))}
      />
      <View style={styles.chipWrap}>
        {dayLabels.map((day) => (
          <ChoiceChip
            key={day.value}
            label={day.label}
            testID={testIds.builder.reminders.day(day.value)}
            selected={reminderDraft.days.includes(day.value)}
            onPress={() =>
              setReminderDraft((current) => ({
                ...current,
                days: current.days.includes(day.value)
                  ? current.days.filter((value) => value !== day.value)
                  : [...current.days, day.value]
              }))
            }
          />
        ))}
      </View>
      <AppTextField
        testID={testIds.builder.reminders.message}
        label="Message"
        value={reminderDraft.message}
        onChangeText={(value) => setReminderDraft((current) => ({ ...current, message: value }))}
      />
      <View style={styles.switchRow}>
        <Text style={[styles.switchLabel, { color: palette.text }]}>Enabled</Text>
        <Switch
          testID={testIds.builder.reminders.enabled}
          value={reminderDraft.enabled}
          onValueChange={(value) => setReminderDraft((current) => ({ ...current, enabled: value }))}
        />
      </View>

      <Pressable testID={testIds.builder.reminders.save} onPress={saveReminder} style={[styles.secondaryButton, { borderColor: palette.border, backgroundColor: palette.card }]}>
        <Text style={[styles.secondaryLabel, { color: palette.text }]}>Save Reminder</Text>
      </Pressable>

      <View style={styles.footerActions}>
        <Pressable testID={testIds.builder.reminders.back} onPress={() => navigation.goBack()} style={[styles.secondaryButton, { borderColor: palette.border, backgroundColor: palette.card }]}>
          <Text style={[styles.secondaryLabel, { color: palette.text }]}>Back</Text>
        </Pressable>
        <Pressable testID={testIds.builder.reminders.next} onPress={() => navigation.navigate("ModuleBuilderReview")} style={[styles.primaryButton, { backgroundColor: palette.primary }]}>
          <Text style={styles.primaryLabel}>Next: Review</Text>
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
  switchRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  },
  switchLabel: {
    fontSize: 15,
    fontWeight: "700"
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
