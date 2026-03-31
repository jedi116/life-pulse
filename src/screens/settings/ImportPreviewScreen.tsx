import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import { ScreenShell } from "../../components/common/ScreenShell";
import { SectionCard } from "../../components/common/SectionCard";
import { useAppContext } from "../../contexts/AppContext";
import { useAppTheme } from "../../hooks/useAppTheme";
import { testIds } from "../../lib/testIds";
import { triggerNotificationHaptic } from "../../services/haptics";
import type { ImportFile } from "../../types";
import type { SettingsStackParamList } from "../../types/navigation";

type Props = NativeStackScreenProps<SettingsStackParamList, "ImportPreview">;

export function ImportPreviewScreen({ navigation, route }: Props) {
  const palette = useAppTheme();
  const { importModules } = useAppContext();
  const payload = JSON.parse(route.params.importPayload) as ImportFile;
  const modules = payload.type === "module_bundle" ? payload.modules ?? [] : payload.module ? [payload.module] : [];

  return (
    <ScreenShell testID={testIds.screen.importPreview} title="Import Preview" subtitle={`${modules.length} module${modules.length === 1 ? "" : "s"} ready to bring in.`}>
      {modules.map((module) => (
        <SectionCard key={module.name} testID={testIds.importPreview.card(module)}>
          <Text style={[styles.name, { color: palette.text }]}>
            {module.icon} {module.name}
          </Text>
          <Text style={[styles.description, { color: palette.textMuted }]}>{module.description}</Text>
          <Text style={[styles.meta, { color: palette.textMuted }]}>
            {module.fields.length} fields · {module.goals.length} goals · {module.reminders.length} reminders
          </Text>
        </SectionCard>
      ))}

      <View style={styles.actions}>
        <Pressable
          testID={testIds.importPreview.importCopy}
          onPress={async () => {
            await importModules(payload, false);
            void triggerNotificationHaptic("success");
            navigation.popToTop();
          }}
          style={[styles.primaryButton, { backgroundColor: palette.primary }]}
        >
          <Text style={styles.primaryLabel}>Import As Copy</Text>
        </Pressable>
        <Pressable
          testID={testIds.importPreview.replaceMatching}
          onPress={async () => {
            await importModules(payload, true);
            void triggerNotificationHaptic("success");
            navigation.popToTop();
          }}
          style={[styles.secondaryButton, { borderColor: palette.border, backgroundColor: palette.card }]}
        >
          <Text style={[styles.secondaryLabel, { color: palette.text }]}>Replace Matching Names</Text>
        </Pressable>
      </View>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  name: {
    fontSize: 18,
    fontWeight: "800"
  },
  description: {
    fontSize: 14,
    lineHeight: 20
  },
  meta: {
    fontSize: 13,
    fontWeight: "600"
  },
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
  }
});
