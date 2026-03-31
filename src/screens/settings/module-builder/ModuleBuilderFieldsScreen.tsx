import React, { useState } from "react";
import { Pressable, StyleSheet, Switch, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import { ChoiceChip } from "../../../components/common/ChoiceChip";
import { AppTextField } from "../../../components/common/TextField";
import { ScreenShell } from "../../../components/common/ScreenShell";
import { EmptyState } from "../../../components/common/EmptyState";
import { useModuleBuilder } from "../../../contexts/ModuleBuilderContext";
import { useAppTheme } from "../../../hooks/useAppTheme";
import { FIELD_TYPE_LABELS } from "../../../lib/constants";
import { testIds } from "../../../lib/testIds";
import type { ModuleField, FieldType } from "../../../types";
import type { ModuleBuilderStackParamList } from "../../../types/navigation";

type Props = NativeStackScreenProps<ModuleBuilderStackParamList, "ModuleBuilderFields">;

function createFieldDraft(sortOrder: number): ModuleField {
  return {
    id: `field_${sortOrder}`,
    label: "",
    type: "number",
    required: false,
    sortOrder
  };
}

export function ModuleBuilderFieldsScreen({ navigation }: Props) {
  const palette = useAppTheme();
  const { draft, addOrUpdateField, removeField } = useModuleBuilder();
  const [fieldDraft, setFieldDraft] = useState<ModuleField>(createFieldDraft(draft.fields.length + 1));
  const [optionsText, setOptionsText] = useState("");

  const saveField = () => {
    if (!fieldDraft.label.trim() || !fieldDraft.id.trim()) {
      return;
    }

    addOrUpdateField({
      ...fieldDraft,
      id: fieldDraft.id.toLowerCase().replace(/[^a-z0-9_]+/g, "_"),
      options:
        ["select", "multi_select", "checklist"].includes(fieldDraft.type) && optionsText.trim().length > 0
          ? optionsText.split(",").map((item) => item.trim()).filter(Boolean)
          : undefined
    });
    setFieldDraft(createFieldDraft(draft.fields.length + 2));
    setOptionsText("");
  };

  const loadField = (field: ModuleField) => {
    setFieldDraft(field);
    setOptionsText(field.options?.join(", ") ?? "");
  };

  return (
    <ScreenShell testID={testIds.screen.moduleBuilderFields} title="Step 2: Fields" subtitle="Add the inputs that define what gets measured each day.">
      {draft.fields.length === 0 ? (
        <EmptyState title="No fields yet" description="Add at least one field so the module can collect real data." />
      ) : (
        draft.fields.map((field) => (
          <Pressable
            key={field.id}
            testID={testIds.builder.fields.existing(field.id)}
            onPress={() => loadField(field)}
            style={[styles.itemCard, { backgroundColor: palette.card, borderColor: palette.border }]}
          >
            <View style={{ flex: 1 }}>
              <Text style={[styles.itemTitle, { color: palette.text }]}>{field.label}</Text>
              <Text style={[styles.itemMeta, { color: palette.textMuted }]}>
                {FIELD_TYPE_LABELS[field.type]} · {field.required ? "Required" : "Optional"}
              </Text>
            </View>
            <Pressable testID={testIds.builder.fields.remove(field.id)} onPress={() => removeField(field.id)}>
              <Text style={[styles.removeLabel, { color: palette.danger }]}>Remove</Text>
            </Pressable>
          </Pressable>
        ))
      )}

      <AppTextField testID={testIds.builder.fields.label} label="Field label" value={fieldDraft.label} onChangeText={(value) => setFieldDraft((current) => ({ ...current, label: value }))} />
      <AppTextField testID={testIds.builder.fields.id} label="Field id" value={fieldDraft.id} onChangeText={(value) => setFieldDraft((current) => ({ ...current, id: value }))} />
      <View style={styles.chipWrap}>
        {(Object.keys(FIELD_TYPE_LABELS) as FieldType[]).map((type) => (
          <ChoiceChip
            key={type}
            label={FIELD_TYPE_LABELS[type]}
            testID={testIds.builder.fields.type(type)}
            selected={fieldDraft.type === type}
            onPress={() => setFieldDraft((current) => ({ ...current, type }))}
          />
        ))}
      </View>
      {["number", "duration", "counter", "percentage"].includes(fieldDraft.type) ? (
        <AppTextField
          testID={testIds.builder.fields.unit}
          label="Unit"
          value={fieldDraft.unit ?? ""}
          onChangeText={(value) => setFieldDraft((current) => ({ ...current, unit: value }))}
        />
      ) : null}
      {["select", "multi_select", "checklist"].includes(fieldDraft.type) ? (
        <AppTextField testID={testIds.builder.fields.options} label="Options (comma separated)" value={optionsText} onChangeText={setOptionsText} />
      ) : null}
      {fieldDraft.type === "rating" ? (
        <View style={styles.chipWrap}>
          {[5, 10].map((value) => (
            <ChoiceChip
              key={value}
              label={`${value} max`}
              testID={testIds.builder.fields.ratingMax(value)}
              selected={(fieldDraft.ratingMax ?? 5) === value}
              onPress={() => setFieldDraft((current) => ({ ...current, ratingMax: value }))}
            />
          ))}
        </View>
      ) : null}
      <AppTextField
        testID={testIds.builder.fields.placeholder}
        label="Placeholder"
        value={fieldDraft.placeholder ?? ""}
        onChangeText={(value) => setFieldDraft((current) => ({ ...current, placeholder: value }))}
      />
      <View style={styles.switchRow}>
        <Text style={[styles.switchLabel, { color: palette.text }]}>Required field</Text>
        <Switch
          testID={testIds.builder.fields.required}
          value={fieldDraft.required}
          onValueChange={(value) => setFieldDraft((current) => ({ ...current, required: value }))}
        />
      </View>

      <Pressable testID={testIds.builder.fields.save} onPress={saveField} style={[styles.secondaryButton, { borderColor: palette.border, backgroundColor: palette.card }]}>
        <Text style={[styles.secondaryLabel, { color: palette.text }]}>Save Field</Text>
      </Pressable>

      <View style={styles.footerActions}>
        <Pressable testID={testIds.builder.fields.back} onPress={() => navigation.goBack()} style={[styles.secondaryButton, { borderColor: palette.border, backgroundColor: palette.card }]}>
          <Text style={[styles.secondaryLabel, { color: palette.text }]}>Back</Text>
        </Pressable>
        <Pressable testID={testIds.builder.fields.next} onPress={() => navigation.navigate("ModuleBuilderGoals")} style={[styles.primaryButton, { backgroundColor: palette.primary }]}>
          <Text style={styles.primaryLabel}>Next: Goals</Text>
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
