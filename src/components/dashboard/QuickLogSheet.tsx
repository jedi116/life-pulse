import React, { useEffect, useMemo, useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";

import { ChoiceChip } from "../common/ChoiceChip";
import { useAppTheme } from "../../hooks/useAppTheme";
import { getModuleAccentColor } from "../../lib/theme";
import { typography } from "../../lib/typography";
import { testIds } from "../../lib/testIds";
import { triggerNotificationHaptic, triggerSelectionHaptic } from "../../services/haptics";
import type { DashboardModuleData, EntryValue, FieldValue, ModuleField } from "../../types";

type QuickLogField = ModuleField & {
  type: "boolean" | "number" | "counter" | "percentage";
};

interface QuickLogSheetProps {
  visible: boolean;
  modules: DashboardModuleData[];
  initialModuleId?: string;
  onClose: () => void;
  onSave: (moduleId: string, values: EntryValue[]) => Promise<void>;
}

function isQuickLogField(field: ModuleField): field is QuickLogField {
  return field.type === "boolean" || field.type === "number" || field.type === "counter" || field.type === "percentage";
}

function stringifyValue(value: FieldValue) {
  if (typeof value === "number") {
    return String(value);
  }

  if (typeof value === "boolean") {
    return value;
  }

  return "";
}

export function QuickLogSheet({ visible, modules, initialModuleId, onClose, onSave }: QuickLogSheetProps) {
  const palette = useAppTheme();
  const [selectedModuleId, setSelectedModuleId] = useState(initialModuleId ?? modules[0]?.module.id ?? "");
  const [drafts, setDrafts] = useState<Record<string, Record<string, string | boolean>>>({});

  useEffect(() => {
    if (!visible) {
      return;
    }

    setSelectedModuleId(initialModuleId ?? modules[0]?.module.id ?? "");
  }, [initialModuleId, modules, visible]);

  const selectedModule = useMemo(
    () => modules.find((item) => item.module.id === selectedModuleId) ?? modules[0],
    [modules, selectedModuleId]
  );

  const fields = useMemo(
    () => selectedModule?.module.fields.filter(isQuickLogField) ?? [],
    [selectedModule]
  );

  const draft = drafts[selectedModule?.module.id ?? ""] ?? {};

  const getFieldValue = (field: QuickLogField) => {
    const draftValue = draft[field.id];
    if (draftValue !== undefined) {
      return draftValue;
    }

    const existingValue = selectedModule?.entry?.values.find((item) => item.fieldId === field.id)?.value;
    return stringifyValue(existingValue);
  };

  const setFieldValue = (fieldId: string, value: string | boolean) => {
    if (!selectedModule) {
      return;
    }

    setDrafts((current) => ({
      ...current,
      [selectedModule.module.id]: {
        ...(current[selectedModule.module.id] ?? {}),
        [fieldId]: value
      }
    }));
  };

  const handleSave = async () => {
    if (!selectedModule) {
      return;
    }

    const values: EntryValue[] = [];

    fields.forEach((field) => {
      const nextValue = getFieldValue(field);

      if (field.type === "boolean" && typeof nextValue === "boolean") {
        values.push({ fieldId: field.id, value: nextValue });
        return;
      }

      if (typeof nextValue !== "string" || nextValue.trim().length === 0) {
        return;
      }

      const numericValue = Number(nextValue);
      if (Number.isNaN(numericValue)) {
        return;
      }

      values.push({ fieldId: field.id, value: numericValue });
    });

    if (values.length > 0) {
      try {
        await onSave(selectedModule.module.id, values);
        void triggerNotificationHaptic("success");
      } catch (error) {
        void triggerNotificationHaptic("error");
        return;
      }
    }

    onClose();
  };

  if (!selectedModule) {
    return null;
  }

  const accentColor = getModuleAccentColor(selectedModule.module.name, palette, selectedModule.module.color);

  return (
    <Modal transparent animationType="slide" visible={visible} onRequestClose={onClose}>
      <Pressable style={styles.scrim} onPress={onClose} />
      <View style={[styles.sheet, { backgroundColor: palette.card, borderColor: palette.border }]}>
        <View style={[styles.handle, { backgroundColor: palette.border }]} />
        <Text testID={testIds.dashboard.quickLogSheet} style={[styles.title, { color: palette.text }]}>
          Quick log
        </Text>
        <Text style={[styles.subtitle, { color: palette.textMuted }]}>
          Capture the essentials in under 10 seconds.
        </Text>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.moduleRow}>
          {modules.map((item) => {
            const active = item.module.id === selectedModule.module.id;
            return (
              <ChoiceChip
                key={item.module.id}
                testID={testIds.dashboard.quickLogSheetModule(item.module)}
                label={item.module.name}
                selected={active}
                onPress={() => setSelectedModuleId(item.module.id)}
                style={active ? { backgroundColor: accentColor, borderColor: accentColor } : undefined}
              />
            );
          })}
        </ScrollView>

        <View style={[styles.moduleHeader, { borderColor: palette.border }]}>
          <Text style={styles.moduleEmoji}>{selectedModule.module.icon}</Text>
          <View style={styles.moduleCopy}>
            <Text style={[styles.moduleTitle, { color: palette.text }]}>{selectedModule.module.name}</Text>
            <Text style={[styles.moduleHint, { color: palette.textMuted }]}>
              {selectedModule.requiredRemaining > 0
                ? `${selectedModule.requiredRemaining} required field${selectedModule.requiredRemaining > 1 ? "s" : ""} left`
                : "You are close to done for today"}
            </Text>
          </View>
        </View>

        <ScrollView style={styles.fieldList} contentContainerStyle={styles.fieldListContent}>
          {fields.map((field) => {
            const value = getFieldValue(field);

            if (field.type === "boolean") {
              return (
                <View key={field.id} style={styles.fieldBlock}>
                  <Text style={[styles.fieldLabel, { color: palette.text }]}>{field.label}</Text>
                  <ChoiceChip
                    label={value === true ? "Done" : "Not yet"}
                    selected={value === true}
                    onPress={() => {
                      void triggerSelectionHaptic();
                      setFieldValue(field.id, value !== true);
                    }}
                  />
                </View>
              );
            }

            return (
              <View key={field.id} style={styles.fieldBlock}>
                <Text style={[styles.fieldLabel, { color: palette.text }]}>{field.label}</Text>
                <TextInput
                  keyboardType="numeric"
                  value={typeof value === "string" ? value : ""}
                  onChangeText={(nextValue) => setFieldValue(field.id, nextValue)}
                  placeholder={field.unit ? `Enter ${field.unit}` : "Enter value"}
                  placeholderTextColor={palette.textTertiary}
                  style={[
                    styles.input,
                    {
                      color: palette.text,
                      borderColor: palette.border,
                      backgroundColor: palette.backgroundSecondary
                    }
                  ]}
                />
              </View>
            );
          })}
        </ScrollView>

        <Pressable
          testID={testIds.dashboard.quickLogSheetSave}
          onPress={() => void handleSave()}
          style={[styles.saveButton, { backgroundColor: accentColor }]}
        >
          <Text style={[styles.saveLabel, { color: palette.textInverse }]}>Save & Close</Text>
        </Pressable>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.28)"
  },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    borderBottomWidth: 0,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 28,
    gap: 14
  },
  handle: {
    width: 44,
    height: 5,
    borderRadius: 999,
    alignSelf: "center"
  },
  title: {
    ...typography.sectionTitle
  },
  subtitle: {
    ...typography.secondary
  },
  moduleRow: {
    gap: 10,
    paddingVertical: 4
  },
  moduleHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderRadius: 18,
    padding: 14
  },
  moduleEmoji: {
    fontSize: 28
  },
  moduleCopy: {
    flex: 1,
    gap: 4
  },
  moduleTitle: {
    ...typography.cardTitle
  },
  moduleHint: {
    ...typography.caption
  },
  fieldList: {
    maxHeight: 280
  },
  fieldListContent: {
    gap: 14,
    paddingBottom: 8
  },
  fieldBlock: {
    gap: 8
  },
  fieldLabel: {
    ...typography.bodyStrong
  },
  input: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    ...typography.body
  },
  saveButton: {
    borderRadius: 18,
    paddingVertical: 14,
    alignItems: "center"
  },
  saveLabel: {
    ...typography.button
  }
});
