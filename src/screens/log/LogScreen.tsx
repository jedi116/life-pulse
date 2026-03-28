import React, { useEffect, useState } from "react";
import { Alert, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import { ScreenShell } from "../../components/common/ScreenShell";
import { SectionCard } from "../../components/common/SectionCard";
import { DateSelector } from "../../components/log/DateSelector";
import { ModuleAccordion } from "../../components/log/ModuleAccordion";
import { SaveIndicator } from "../../components/log/SaveIndicator";
import { useAppContext } from "../../contexts/AppContext";
import { useAppTheme } from "../../hooks/useAppTheme";
import { formatFullDate, getTodayKey, isDateLocked } from "../../lib/dateUtils";
import type { LogStackParamList } from "../../types/navigation";
import type { SaveState } from "../../types";

type Props = NativeStackScreenProps<LogStackParamList, "Log">;

export function LogScreen({ route }: Props) {
  const palette = useAppTheme();
  const { user, modules, entries, upsertEntry, getDashboardData, isOnline } = useAppContext();
  const [date, setDate] = useState(route.params?.date ?? getTodayKey());
  const [saveState, setSaveState] = useState<SaveState>("idle");

  useEffect(() => {
    if (route.params?.date) {
      setDate(route.params.date);
    }
  }, [route.params?.date]);

  const activeModules = modules.filter((module) => module.isActive);
  const summary = getDashboardData("daily", date);

  return (
    <ScreenShell title="Daily Log" subtitle={formatFullDate(date)}>
      <DateSelector
        date={date}
        weekStartsOn={user?.settings.weekStartDay ?? 1}
        strictMode={user?.settings.strictMode ?? true}
        isLocked={(dateKey) => isDateLocked(dateKey, user?.settings.strictMode ?? true)}
        onSelect={setDate}
      />

      <SaveIndicator state={saveState === "saved" && !isOnline ? "offline" : saveState} />

      {activeModules.map((module) => {
        const entry = entries.find((item) => item.moduleId === module.id && item.date === date);
        return (
          <ModuleAccordion
            key={module.id}
            module={module}
            entry={entry}
            locked={isDateLocked(date, user?.settings.strictMode ?? true)}
            onChange={async (fieldId, value) => {
              try {
                setSaveState(isOnline ? "saving" : "offline");
                await upsertEntry(module.id, date, [{ fieldId, value }]);
                setSaveState(isOnline ? "saved" : "offline");
              } catch (error) {
                Alert.alert("Unable to save entry", error instanceof Error ? error.message : "Try again.");
              }
            }}
          />
        );
      })}

      <SectionCard>
        <Text style={{ color: palette.text, fontSize: 18, fontWeight: "800" }}>Daily Summary</Text>
        <Text style={{ color: palette.textMuted, fontSize: 14 }}>Life Score: {Math.round(summary.lifeScore)}%</Text>
        <View style={{ gap: 8 }}>
          {summary.modules.map((item) => (
            <Text key={item.module.id} style={{ color: palette.text }}>
              {item.module.icon} {item.module.name}: {Math.round(item.score)}%
            </Text>
          ))}
        </View>
      </SectionCard>
    </ScreenShell>
  );
}

