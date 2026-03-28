import React, { useState } from "react";
import { Alert } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import { IncompleteBanner } from "../../components/dashboard/IncompleteBanner";
import { LifeScoreCard } from "../../components/dashboard/LifeScoreCard";
import { ModuleCard } from "../../components/dashboard/ModuleCard";
import { ScreenShell } from "../../components/common/ScreenShell";
import { SegmentedControl } from "../../components/common/SegmentedControl";
import { formatHeaderDate, getGreeting, getTodayKey } from "../../lib/dateUtils";
import { useAppContext } from "../../contexts/AppContext";
import type { DashboardStackParamList, MainTabParamList } from "../../types/navigation";

type Props = NativeStackScreenProps<DashboardStackParamList, "Dashboard">;

export function DashboardScreen({ navigation }: Props) {
  const { user, getDashboardData, quickLog } = useAppContext();
  const [cadence, setCadence] = useState<"daily" | "weekly">(user?.settings.defaultView ?? "daily");
  const todayKey = getTodayKey();
  const snapshot = getDashboardData(cadence, todayKey);
  const parentNavigation = navigation.getParent<any>();

  const goToLog = (moduleId?: string) => {
    parentNavigation?.navigate("LogTab", {
      screen: "Log",
      params: {
        moduleId,
        date: todayKey
      }
    });
  };

  return (
    <ScreenShell title={`${getGreeting()}, ${user?.name.split(" ")[0] ?? "Builder"}`} subtitle={formatHeaderDate(todayKey)}>
      <LifeScoreCard
        score={snapshot.lifeScore}
        trend={snapshot.trend}
        onPress={() => parentNavigation?.navigate("TrendsTab")}
      />

      <SegmentedControl
        options={[
          { label: "Today", value: "daily" },
          { label: "This Week", value: "weekly" }
        ]}
        value={cadence}
        onChange={setCadence}
      />

      {snapshot.incompleteModules.map((module) => (
        <IncompleteBanner key={module.id} module={module} onPress={() => goToLog(module.id)} />
      ))}

      {snapshot.modules.map((moduleData) => (
        <ModuleCard
          key={moduleData.module.id}
          data={moduleData}
          onPress={() => navigation.navigate("ModuleDetail", { moduleId: moduleData.module.id })}
          onLogPress={() => goToLog(moduleData.module.id)}
          onQuickLog={async (fieldId, nextValue) => {
            try {
              await quickLog(moduleData.module.id, todayKey, fieldId, nextValue);
            } catch (error) {
              Alert.alert("Unable to quick log", error instanceof Error ? error.message : "Try again.");
            }
          }}
        />
      ))}
    </ScreenShell>
  );
}
