import React from "react";
import { Alert, Pressable, StyleSheet, Switch, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import { AppTextField } from "../../components/common/TextField";
import { ScreenShell } from "../../components/common/ScreenShell";
import { SectionCard } from "../../components/common/SectionCard";
import { SegmentedControl } from "../../components/common/SegmentedControl";
import { useAppContext } from "../../contexts/AppContext";
import { useAppTheme } from "../../hooks/useAppTheme";
import type { SettingsStackParamList } from "../../types/navigation";

type Props = NativeStackScreenProps<SettingsStackParamList, "Settings">;

export function SettingsScreen({ navigation }: Props) {
  const palette = useAppTheme();
  const { user, updateProfile, updateSettings, signOut } = useAppContext();

  if (!user) {
    return null;
  }

  return (
    <ScreenShell title="Settings" subtitle="Shape how LifePulse measures, reminds, and keeps you honest.">
      <SectionCard>
        <Text style={[styles.sectionTitle, { color: palette.text }]}>Profile & Account</Text>
        <AppTextField label="Name" value={user.name} onChangeText={(value) => updateProfile({ name: value })} />
        <AppTextField label="Email" value={user.email} editable={false} />
        <AppTextField label="Timezone" value={user.timezone} onChangeText={(value) => updateProfile({ timezone: value })} />
        <Pressable onPress={signOut} style={[styles.secondaryButton, { borderColor: palette.border }]}>
          <Text style={[styles.secondaryLabel, { color: palette.text }]}>Sign Out</Text>
        </Pressable>
      </SectionCard>

      <SectionCard>
        <Text style={[styles.sectionTitle, { color: palette.text }]}>Preferences</Text>
        <SegmentedControl
          options={[
            { label: "Daily", value: "daily" },
            { label: "Weekly", value: "weekly" }
          ]}
          value={user.settings.defaultView}
          onChange={(value) => updateSettings({ defaultView: value })}
        />
        <SegmentedControl
          options={[
            { label: "Sunday", value: 0 },
            { label: "Monday", value: 1 }
          ]}
          value={user.settings.weekStartDay}
          onChange={(value) => updateSettings({ weekStartDay: value })}
        />
        <SegmentedControl
          options={[
            { label: "Light", value: "light" },
            { label: "Dark", value: "dark" },
            { label: "System", value: "system" }
          ]}
          value={user.settings.theme}
          onChange={(value) => updateSettings({ theme: value })}
        />
      </SectionCard>

      <SectionCard>
        <Text style={[styles.sectionTitle, { color: palette.text }]}>Accountability</Text>
        <View style={styles.toggleRow}>
          <View style={styles.toggleCopy}>
            <Text style={[styles.toggleTitle, { color: palette.text }]}>Strict Mode</Text>
            <Text style={[styles.toggleSubtitle, { color: palette.textMuted }]}>Lock edits before yesterday to keep the data honest.</Text>
          </View>
          <Switch
            value={user.settings.strictMode}
            onValueChange={(value) => {
              if (value) {
                updateSettings({ strictMode: true });
                return;
              }

              Alert.alert(
                "Turn off Strict Mode?",
                "Strict Mode keeps your data honest by preventing retroactive edits. Are you sure you want to weaken it?",
                [
                  { text: "Keep Strict Mode On", style: "cancel" },
                  {
                    text: "Turn Off",
                    style: "destructive",
                    onPress: () => updateSettings({ strictMode: false })
                  }
                ]
              );
            }}
          />
        </View>
        <SegmentedControl
          options={[
            { label: "70%", value: 70 },
            { label: "80%", value: 80 },
            { label: "90%", value: 90 }
          ]}
          value={user.settings.streakThreshold}
          onChange={(value) => updateSettings({ streakThreshold: value })}
        />
      </SectionCard>

      <SectionCard>
        <Text style={[styles.sectionTitle, { color: palette.text }]}>Notifications</Text>
        <View style={styles.toggleRow}>
          <View style={styles.toggleCopy}>
            <Text style={[styles.toggleTitle, { color: palette.text }]}>Enable all reminders</Text>
            <Text style={[styles.toggleSubtitle, { color: palette.textMuted }]}>Per-module reminders still live inside Module Manager.</Text>
          </View>
          <Switch
            value={user.settings.notificationsEnabled}
            onValueChange={(value) => updateSettings({ notificationsEnabled: value })}
          />
        </View>
      </SectionCard>

      <SectionCard>
        <Text style={[styles.sectionTitle, { color: palette.text }]}>Module Manager</Text>
        <Pressable
          onPress={() => navigation.navigate("ModuleManager")}
          style={[styles.primaryButton, { backgroundColor: palette.primary }]}
        >
          <Text style={styles.primaryLabel}>Open Module Manager</Text>
        </Pressable>
      </SectionCard>

      <SectionCard>
        <Text style={[styles.sectionTitle, { color: palette.text }]}>About</Text>
        <Text style={[styles.bodyText, { color: palette.textMuted }]}>Version 1.0.0</Text>
        <Text style={[styles.bodyText, { color: palette.textMuted }]}>Built with love and discipline.</Text>
      </SectionCard>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  sectionTitle: {
    fontSize: 18,
    fontWeight: "800"
  },
  secondaryButton: {
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 12,
    alignItems: "center"
  },
  secondaryLabel: {
    fontSize: 15,
    fontWeight: "800"
  },
  toggleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12
  },
  toggleCopy: {
    flex: 1,
    gap: 4
  },
  toggleTitle: {
    fontSize: 15,
    fontWeight: "800"
  },
  toggleSubtitle: {
    fontSize: 13,
    lineHeight: 18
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
  bodyText: {
    fontSize: 14,
    lineHeight: 20
  }
});

