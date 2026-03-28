import React from "react";
import { Alert, Pressable, StyleSheet, Switch, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import { EmptyState } from "../../components/common/EmptyState";
import { ScreenShell } from "../../components/common/ScreenShell";
import { SectionCard } from "../../components/common/SectionCard";
import { useAppContext } from "../../contexts/AppContext";
import { useModuleBuilder } from "../../contexts/ModuleBuilderContext";
import { useAppTheme } from "../../hooks/useAppTheme";
import { exportAllModules, exportModuleConfig, importConfigFile } from "../../lib/configIO";
import type { SettingsStackParamList } from "../../types/navigation";

type Props = NativeStackScreenProps<SettingsStackParamList, "ModuleManager">;

export function ModuleManagerScreen({ navigation }: Props) {
  const palette = useAppTheme();
  const { modules, toggleModuleActive, reorderModules, deleteModule } = useAppContext();
  const { startCreate } = useModuleBuilder();

  const moveModule = (moduleId: string, direction: -1 | 1) => {
    const ordered = modules.slice().sort((left, right) => left.sortOrder - right.sortOrder);
    const index = ordered.findIndex((item) => item.id === moduleId);
    const nextIndex = index + direction;
    if (index < 0 || nextIndex < 0 || nextIndex >= ordered.length) {
      return;
    }

    const next = ordered.slice();
    const [selected] = next.splice(index, 1);
    next.splice(nextIndex, 0, selected);
    reorderModules(next.map((item) => item.id));
  };

  return (
    <ScreenShell title="Module Manager" subtitle="Create, reorder, import, export, and tune the modules that shape your score.">
      <View style={styles.actions}>
        <Pressable
          onPress={() => {
            startCreate();
            navigation.navigate("ModuleBuilder", { screen: "ModuleBuilderBasics" });
          }}
          style={[styles.primaryButton, { backgroundColor: palette.primary }]}
        >
          <Text style={styles.primaryLabel}>Create New Module</Text>
        </Pressable>

        <Pressable
          onPress={async () => {
            const result = await importConfigFile();
            if (result) {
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
          onPress={async () => {
            await exportAllModules(modules);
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
            <SectionCard key={module.id} style={{ borderLeftWidth: 6, borderLeftColor: module.color }}>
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
                <Switch value={module.isActive} onValueChange={(value) => toggleModuleActive(module.id, value)} />
              </View>

              <View style={styles.buttonRow}>
                <Pressable
                  onPress={() => navigation.navigate("ModuleEditor", { moduleId: module.id })}
                  style={[styles.inlineButton, { backgroundColor: palette.primary }]}
                >
                  <Text style={styles.inlinePrimaryLabel}>Edit</Text>
                </Pressable>
                <Pressable
                  onPress={async () => {
                    await exportModuleConfig(module);
                  }}
                  style={[styles.inlineButton, { backgroundColor: palette.badge }]}
                >
                  <Text style={[styles.inlineSecondaryLabel, { color: palette.text }]}>Export</Text>
                </Pressable>
                <Pressable
                  disabled={index === 0}
                  onPress={() => moveModule(module.id, -1)}
                  style={[styles.inlineButton, { backgroundColor: palette.badge, opacity: index === 0 ? 0.5 : 1 }]}
                >
                  <Text style={[styles.inlineSecondaryLabel, { color: palette.text }]}>Up</Text>
                </Pressable>
                <Pressable
                  disabled={index === ordered.length - 1}
                  onPress={() => moveModule(module.id, 1)}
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
                onPress={() =>
                  Alert.alert(
                    "Delete module?",
                    "You can soft delete by toggling it inactive, or permanently remove all related data.",
                    [
                      { text: "Cancel", style: "cancel" },
                      { text: "Deactivate", onPress: () => toggleModuleActive(module.id, false) },
                      {
                        text: "Delete Permanently",
                        style: "destructive",
                        onPress: () => deleteModule(module.id, true)
                      }
                    ]
                  )
                }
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

