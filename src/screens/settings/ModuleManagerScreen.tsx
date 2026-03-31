import React from "react";
import { Pressable, StyleSheet, Switch, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import { EmptyState } from "../../components/common/EmptyState";
import { ScreenShell } from "../../components/common/ScreenShell";
import { SectionCard } from "../../components/common/SectionCard";
import { useAppContext } from "../../contexts/AppContext";
import { useModuleBuilder } from "../../contexts/ModuleBuilderContext";
import { useAppTheme } from "../../hooks/useAppTheme";
import { useRefreshFeedback } from "../../hooks/useRefreshFeedback";
import { exportAllModules, exportModuleConfig, importConfigFile } from "../../lib/configIO";
import { testIds } from "../../lib/testIds";
import { chooseConfirmation } from "../../services/confirmAction";
import { triggerImpactHaptic, triggerNotificationHaptic, triggerSelectionHaptic } from "../../services/haptics";
import type { SettingsStackParamList } from "../../types/navigation";

type Props = NativeStackScreenProps<SettingsStackParamList, "ModuleManager">;

export function ModuleManagerScreen({ navigation }: Props) {
  const palette = useAppTheme();
  const { modules, toggleModuleActive, reorderModules, deleteModule } = useAppContext();
  const { startCreate } = useModuleBuilder();
  const { refreshing, onRefresh } = useRefreshFeedback();

  const moveModule = async (moduleId: string, direction: -1 | 1) => {
    const ordered = modules.slice().sort((left, right) => left.sortOrder - right.sortOrder);
    const index = ordered.findIndex((item) => item.id === moduleId);
    const nextIndex = index + direction;
    if (index < 0 || nextIndex < 0 || nextIndex >= ordered.length) {
      return;
    }

    const next = ordered.slice();
    const [selected] = next.splice(index, 1);
    next.splice(nextIndex, 0, selected);
    await reorderModules(next.map((item) => item.id));
  };

  return (
    <ScreenShell
      testID={testIds.screen.moduleManager}
      title="Module Manager"
      subtitle="Create, reorder, import, export, and tune the modules that shape your score."
      refreshing={refreshing}
      onRefresh={onRefresh}
      refreshLabel="Refreshing modules"
    >
      <View style={styles.actions}>
        <Pressable
          testID={testIds.moduleManager.createModule}
          onPress={() => {
            void triggerImpactHaptic("medium");
            startCreate();
            navigation.navigate("ModuleBuilder", { screen: "ModuleBuilderBasics" });
          }}
          style={[styles.primaryButton, { backgroundColor: palette.primary }]}
        >
          <Text style={styles.primaryLabel}>Create New Module</Text>
        </Pressable>

        <Pressable
          testID={testIds.moduleManager.importConfig}
          onPress={async () => {
            const result = await importConfigFile();
            if (result) {
              void triggerNotificationHaptic("success");
              navigation.navigate("ImportPreview", {
                importPayload: JSON.stringify(result)
              });
            }
          }}
          style={[styles.secondaryButton, { borderColor: palette.border, backgroundColor: palette.card }]}
        >
          <Text style={[styles.secondaryLabel, { color: palette.text }]}>Import Config</Text>
        </Pressable>

        <Pressable
          testID={testIds.moduleManager.exportAll}
          onPress={async () => {
            await exportAllModules(modules);
            void triggerNotificationHaptic("success");
          }}
          style={[styles.secondaryButton, { borderColor: palette.border, backgroundColor: palette.card }]}
        >
          <Text style={[styles.secondaryLabel, { color: palette.text }]}>Export All</Text>
        </Pressable>
      </View>

      {modules.length === 0 ? (
        <EmptyState title="No modules yet" description="Create your first module or import one from a shared config." />
      ) : (
        modules
          .slice()
          .sort((left, right) => left.sortOrder - right.sortOrder)
          .map((module, index, ordered) => (
            <SectionCard key={module.id} testID={testIds.moduleManager.card(module)} style={{ borderLeftWidth: 6, borderLeftColor: module.color }}>
              <View style={styles.rowBetween}>
                <View style={styles.moduleCopy}>
                  <Text style={styles.icon}>{module.icon}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.moduleName, { color: palette.text }]}>{module.name}</Text>
                    <Text style={[styles.moduleMeta, { color: palette.textMuted }]}>
                      Weight {module.weight} · {module.fields.length} fields
                    </Text>
                  </View>
                </View>
                <Switch
                  testID={testIds.moduleManager.toggle(module)}
                  value={module.isActive}
                  onValueChange={async (value) => {
                    void triggerSelectionHaptic();
                    await toggleModuleActive(module.id, value);
                  }}
                />
              </View>

              <View style={styles.buttonRow}>
                <Pressable
                  testID={testIds.moduleManager.edit(module)}
                  onPress={() => {
                    void triggerImpactHaptic("light");
                    navigation.navigate("ModuleEditor", { moduleId: module.id });
                  }}
                  style={[styles.inlineButton, { backgroundColor: palette.primary }]}
                >
                  <Text style={styles.inlinePrimaryLabel}>Edit</Text>
                </Pressable>
                <Pressable
                  testID={testIds.moduleManager.export(module)}
                  onPress={async () => {
                    await exportModuleConfig(module);
                    void triggerNotificationHaptic("success");
                  }}
                  style={[styles.inlineButton, { backgroundColor: palette.badge }]}
                >
                  <Text style={[styles.inlineSecondaryLabel, { color: palette.text }]}>Export</Text>
                </Pressable>
                <Pressable
                  testID={testIds.moduleManager.up(module)}
                  disabled={index === 0}
                  onPress={async () => {
                    void triggerSelectionHaptic();
                    await moveModule(module.id, -1);
                  }}
                  style={[styles.inlineButton, { backgroundColor: palette.badge, opacity: index === 0 ? 0.5 : 1 }]}
                >
                  <Text style={[styles.inlineSecondaryLabel, { color: palette.text }]}>Up</Text>
                </Pressable>
                <Pressable
                  testID={testIds.moduleManager.down(module)}
                  disabled={index === ordered.length - 1}
                  onPress={async () => {
                    void triggerSelectionHaptic();
                    await moveModule(module.id, 1);
                  }}
                  style={[
                    styles.inlineButton,
                    {
                      backgroundColor: palette.badge,
                      opacity: index === ordered.length - 1 ? 0.5 : 1
                    }
                  ]}
                >
                  <Text style={[styles.inlineSecondaryLabel, { color: palette.text }]}>Down</Text>
                </Pressable>
              </View>

              <Pressable
                testID={testIds.moduleManager.delete(module)}
                onPress={async () => {
                  const choice = await chooseConfirmation(
                    testIds.confirm.moduleDelete(module),
                    "Delete module?",
                    "You can soft delete by toggling it inactive, or permanently remove all related data.",
                    [
                      { id: "cancel", text: "Cancel", style: "cancel" },
                      { id: "deactivate", text: "Deactivate" },
                      { id: "delete_permanently", text: "Delete Permanently", style: "destructive" }
                    ]
                  );

                  if (choice === "deactivate") {
                    void triggerSelectionHaptic();
                    await toggleModuleActive(module.id, false);
                  }

                  if (choice === "delete_permanently") {
                    void triggerNotificationHaptic("warning");
                    await deleteModule(module.id, true);
                  }
                }}
              >
                <Text style={[styles.deleteText, { color: palette.danger }]}>Delete Module</Text>
              </Pressable>
            </SectionCard>
          ))
      )}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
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
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12
  },
  moduleCopy: {
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
    flex: 1
  },
  icon: {
    fontSize: 26
  },
  moduleName: {
    fontSize: 17,
    fontWeight: "800"
  },
  moduleMeta: {
    fontSize: 13
  },
  buttonRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10
  },
  inlineButton: {
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10
  },
  inlinePrimaryLabel: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800"
  },
  inlineSecondaryLabel: {
    fontSize: 13,
    fontWeight: "800"
  },
  deleteText: {
    fontSize: 14,
    fontWeight: "700"
  }
});
