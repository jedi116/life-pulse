import React, { useEffect, useState } from "react";
import { Alert, Pressable, StyleSheet, Switch, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import { AppTextField } from "../../components/common/TextField";
import { ScreenShell } from "../../components/common/ScreenShell";
import { SectionCard } from "../../components/common/SectionCard";
import { SegmentedControl } from "../../components/common/SegmentedControl";
import { useAppContext } from "../../contexts/AppContext";
import { useAppTheme } from "../../hooks/useAppTheme";
import { useRefreshFeedback } from "../../hooks/useRefreshFeedback";
import { typography } from "../../lib/typography";
import { testIds } from "../../lib/testIds";
import { chooseConfirmation } from "../../services/confirmAction";
import { triggerImpactHaptic, triggerSelectionHaptic } from "../../services/haptics";
import type { SettingsStackParamList } from "../../types/navigation";

type Props = NativeStackScreenProps<SettingsStackParamList, "Settings">;

export function SettingsScreen({ navigation }: Props) {
  const palette = useAppTheme();
  const { user, updateProfile, updateSettings, signOut } = useAppContext();
  const { refreshing, onRefresh } = useRefreshFeedback();
  const [nameDraft, setNameDraft] = useState("");
  const [timezoneDraft, setTimezoneDraft] = useState("");

  useEffect(() => {
    if (!user) {
      return;
    }

    setNameDraft(user.name);
    setTimezoneDraft(user.timezone);
  }, [user]);

  if (!user) {
    return null;
  }

  const commitProfileField = (field: "name" | "timezone", nextValue: string) => {
    const normalized = nextValue.trim();

    if (field === "name") {
      const finalValue = normalized || "LifePulse User";
      if (finalValue !== user.name) {
        updateProfile({ name: finalValue });
      }
      setNameDraft(finalValue);
      return;
    }

    const finalValue = normalized || Intl.DateTimeFormat().resolvedOptions().timeZone || user.timezone;
    if (finalValue !== user.timezone) {
      updateProfile({ timezone: finalValue });
    }
    setTimezoneDraft(finalValue);
  };

  return (
    <ScreenShell
      testID={testIds.screen.settings}
      title="Settings"
      subtitle="Shape how LifePulse measures, reminds, and keeps you honest."
      refreshing={refreshing}
      onRefresh={onRefresh}
      refreshLabel="Refreshing preferences"
    >
      <SectionCard>
        <Text style={[styles.sectionTitle, { color: palette.text }]}>Profile & Account</Text>
        <AppTextField
          testID={testIds.settings.name}
          label="Name"
          value={nameDraft}
          onChangeText={setNameDraft}
          onBlur={() => commitProfileField("name", nameDraft)}
          onSubmitEditing={() => commitProfileField("name", nameDraft)}
        />
        <AppTextField testID={testIds.settings.email} label="Email" value={user.email} editable={false} />
        <AppTextField
          testID={testIds.settings.timezone}
          label="Timezone"
          value={timezoneDraft}
          onChangeText={setTimezoneDraft}
          onBlur={() => commitProfileField("timezone", timezoneDraft)}
          onSubmitEditing={() => commitProfileField("timezone", timezoneDraft)}
        />
        <Pressable
          testID={testIds.settings.signOut}
          onPress={() => {
            void triggerImpactHaptic("light");
            signOut();
          }}
          style={[styles.secondaryButton, { borderColor: palette.border }]}
        >
          <Text style={[styles.secondaryLabel, { color: palette.text }]}>Sign Out</Text>
        </Pressable>
      </SectionCard>

      <SectionCard>
        <Text style={[styles.sectionTitle, { color: palette.text }]}>Preferences</Text>
        <View style={styles.preferenceGroup}>
          <Text style={[styles.preferenceLabel, { color: palette.textMuted }]}>Default cadence</Text>
          <SegmentedControl
            options={[
              { label: "Daily", value: "daily" },
              { label: "Weekly", value: "weekly" }
          ]}
          value={user.settings.defaultView}
          onChange={(value) => updateSettings({ defaultView: value })}
          testIDPrefix="seg.settings.default_view"
        />
        </View>

        <View style={styles.preferenceGroup}>
          <Text style={[styles.preferenceLabel, { color: palette.textMuted }]}>Week starts on</Text>
          <SegmentedControl
            options={[
              { label: "Sunday", value: 0 },
              { label: "Monday", value: 1 }
          ]}
          value={user.settings.weekStartDay}
          onChange={(value) => updateSettings({ weekStartDay: value })}
          testIDPrefix="seg.settings.week_start"
        />
        </View>

        <View style={styles.preferenceGroup}>
          <Text style={[styles.preferenceLabel, { color: palette.textMuted }]}>Theme mode</Text>
          <SegmentedControl
            options={[
              { label: "System", value: "system" },
              { label: "Light", value: "light" },
              { label: "Dark", value: "dark" }
          ]}
          value={user.settings.themeMode}
          onChange={(value) => updateSettings({ themeMode: value })}
          testIDPrefix="seg.settings.theme_mode"
        />
        </View>

        <View style={styles.preferenceGroup}>
          <Text style={[styles.preferenceLabel, { color: palette.textMuted }]}>Theme style</Text>
          <SegmentedControl
            options={[
              { label: "Warm", value: "warm" },
              { label: "Neon", value: "neon" },
              { label: "Neon All", value: "neon_always" }
          ]}
          value={user.settings.themeStyle}
          onChange={(value) => updateSettings({ themeStyle: value })}
          testIDPrefix="seg.settings.theme_style"
        />
        </View>

        <Text style={[styles.preferenceHint, { color: palette.textMuted }]}>
          Warm follows paper in light mode and espresso in dark mode. Neon keeps the light theme warm and swaps dark mode to high-contrast energy.
        </Text>

        <View style={styles.preferenceGroup}>
          <Text style={[styles.preferenceLabel, { color: palette.textMuted }]}>Nudges begin after</Text>
          <SegmentedControl
            options={[
              { label: "6 PM", value: 18 },
              { label: "8 PM", value: 20 },
              { label: "10 PM", value: 22 }
          ]}
          value={user.settings.nudgeStartHour}
          onChange={(value) => updateSettings({ nudgeStartHour: value })}
          testIDPrefix="seg.settings.nudge_hour"
        />
        </View>
      </SectionCard>

      <SectionCard>
        <Text style={[styles.sectionTitle, { color: palette.text }]}>Accountability</Text>
        <View style={styles.toggleRow}>
          <View style={styles.toggleCopy}>
            <Text style={[styles.toggleTitle, { color: palette.text }]}>Strict Mode</Text>
            <Text style={[styles.toggleSubtitle, { color: palette.textMuted }]}>Lock edits before yesterday to keep the data honest.</Text>
          </View>
          <Switch
            testID={testIds.settings.strictMode}
            value={user.settings.strictMode}
            onValueChange={async (value) => {
              if (value) {
                void triggerSelectionHaptic();
                updateSettings({ strictMode: true });
                return;
              }

              const choice = await chooseConfirmation(
                testIds.confirm.strictModeDisable,
                "Turn off Strict Mode?",
                "Strict Mode keeps your data honest by preventing retroactive edits. Are you sure you want to weaken it?",
                [
                  { id: "cancel", text: "Keep Strict Mode On", style: "cancel" },
                  { id: "confirm", text: "Turn Off", style: "destructive" }
                ]
              );

              if (choice === "confirm") {
                void triggerSelectionHaptic();
                updateSettings({ strictMode: false });
              }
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
        testIDPrefix="seg.settings.streak_threshold"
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
            testID={testIds.settings.notifications}
            value={user.settings.notificationsEnabled}
            onValueChange={(value) => {
              void triggerSelectionHaptic();
              updateSettings({ notificationsEnabled: value });
            }}
          />
        </View>
      </SectionCard>

      <SectionCard>
        <Text style={[styles.sectionTitle, { color: palette.text }]}>Module Manager</Text>
        <Pressable
          testID={testIds.settings.openModuleManager}
          onPress={() => {
            void triggerImpactHaptic("light");
            navigation.navigate("ModuleManager");
          }}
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
    ...typography.sectionTitle
  },
  preferenceGroup: {
    gap: 8
  },
  preferenceLabel: {
    ...typography.secondaryStrong
  },
  preferenceHint: {
    ...typography.caption
  },
  secondaryButton: {
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 12,
    alignItems: "center"
  },
  secondaryLabel: {
    ...typography.button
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
    ...typography.bodyStrong
  },
  toggleSubtitle: {
    ...typography.secondary
  },
  primaryButton: {
    borderRadius: 18,
    paddingVertical: 14,
    alignItems: "center"
  },
  primaryLabel: {
    ...typography.button
  },
  bodyText: {
    ...typography.body
  }
});
