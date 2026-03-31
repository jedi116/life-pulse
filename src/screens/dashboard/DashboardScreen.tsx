import React, { useEffect, useMemo, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Alert, Animated, Pressable, StyleSheet, Text, View } from "react-native";
import { Plus } from "@tamagui/lucide-icons";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAppTheme } from "../../hooks/useAppTheme";
import { useRefreshFeedback } from "../../hooks/useRefreshFeedback";
import { IncompleteBanner } from "../../components/dashboard/IncompleteBanner";
import { LifeScoreCard } from "../../components/dashboard/LifeScoreCard";
import { ModuleCard } from "../../components/dashboard/ModuleCard";
import { QuickLogSheet } from "../../components/dashboard/QuickLogSheet";
import { StreakMilestoneModal } from "../../components/dashboard/StreakMilestoneModal";
import { ScreenShell } from "../../components/common/ScreenShell";
import { SegmentedControl } from "../../components/common/SegmentedControl";
import { STORAGE_KEYS } from "../../lib/constants";
import { typography } from "../../lib/typography";
import { formatHeaderDate, getGreeting, getTodayKey } from "../../lib/dateUtils";
import { testIds } from "../../lib/testIds";
import { triggerImpactHaptic, triggerNotificationHaptic } from "../../services/haptics";
import { useAppContext } from "../../contexts/AppContext";
import type { DashboardStackParamList } from "../../types/navigation";

type Props = NativeStackScreenProps<DashboardStackParamList, "Dashboard">;

export function DashboardScreen({ navigation }: Props) {
  const { user, getDashboardData, quickLog } = useAppContext();
  const palette = useAppTheme();
  const insets = useSafeAreaInsets();
  const [cadence, setCadence] = useState<"daily" | "weekly">(user?.settings.defaultView ?? "daily");
  const [quickLogVisible, setQuickLogVisible] = useState(false);
  const [quickLogModuleId, setQuickLogModuleId] = useState<string | undefined>();
  const [celebration, setCelebration] = useState<{ moduleName: string; moduleIcon: string; streak: number } | null>(null);
  const [shownMilestones, setShownMilestones] = useState<Record<string, number[]>>({});
  const { refreshing, onRefresh } = useRefreshFeedback();
  const todayKey = getTodayKey();
  const snapshot = getDashboardData(cadence, todayKey);
  const parentNavigation = navigation.getParent<any>();
  const cardAnimations = useRef<Animated.Value[]>([]);
  const fabShadowStyle =
    typeof palette.shadow === "string"
      ? {
          boxShadow: `0px 4px 16px ${palette.shadow}`
        }
      : undefined;
  const currentHour = new Date().getHours();
  const incompleteCount = snapshot.incompleteModules.length;
  const nudgeStartHour = user?.settings.nudgeStartHour ?? 18;
  const showNudge = incompleteCount > 0 && currentHour >= nudgeStartHour;
  const isLateNudge = currentHour >= 22;

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEYS.streakCelebrations)
      .then((value) => {
        if (!value) {
          return;
        }

        setShownMilestones(JSON.parse(value) as Record<string, number[]>);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    cardAnimations.current = snapshot.modules.map(
      (_, index) => cardAnimations.current[index] ?? new Animated.Value(0)
    );

    cardAnimations.current.forEach((value) => value.setValue(0));

    Animated.stagger(
      60,
      cardAnimations.current.map((value) =>
        Animated.timing(value, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true
        })
      )
    ).start();
  }, [snapshot.modules]);

  useEffect(() => {
    const milestones = new Set([7, 14, 21, 30, 60, 90]);
    const nextCelebration = snapshot.modules.find((item) => {
      if (!milestones.has(item.streak.currentStreak)) {
        return false;
      }

      return !(shownMilestones[item.module.id] ?? []).includes(item.streak.currentStreak);
    });

    if (!nextCelebration) {
      return;
    }

    const nextShownMilestones = {
      ...shownMilestones,
      [nextCelebration.module.id]: [
        ...(shownMilestones[nextCelebration.module.id] ?? []),
        nextCelebration.streak.currentStreak
      ]
    };

    setShownMilestones(nextShownMilestones);
    setCelebration({
      moduleName: nextCelebration.module.name,
      moduleIcon: nextCelebration.module.icon,
      streak: nextCelebration.streak.currentStreak
    });
    AsyncStorage.setItem(STORAGE_KEYS.streakCelebrations, JSON.stringify(nextShownMilestones)).catch(() => undefined);
  }, [shownMilestones, snapshot.modules]);

  const goToLog = (moduleId?: string) => {
    parentNavigation?.navigate("LogTab", {
      screen: "Log",
      params: {
        moduleId,
        date: todayKey
      }
    });
  };

  const openQuickLog = (moduleId?: string) => {
    void triggerImpactHaptic("medium");
    setQuickLogModuleId(moduleId ?? snapshot.modules[0]?.module.id);
    setQuickLogVisible(true);
  };

  const greeting = useMemo(
    () => `${getGreeting()}, ${user?.name.split(" ")[0] ?? "Builder"}`,
    [user?.name]
  );
  const contentStyle = useMemo(
    () => ({
      paddingBottom: 120 + insets.bottom
    }),
    [insets.bottom]
  );

  return (
    <View style={styles.container}>
      <ScreenShell
        testID={testIds.screen.dashboard}
        title={greeting}
        subtitle={formatHeaderDate(todayKey)}
        contentStyle={contentStyle}
        refreshing={refreshing}
        onRefresh={onRefresh}
        refreshLabel="Refreshing today’s pulse"
      >
        <LifeScoreCard
          score={snapshot.lifeScore}
          trend={snapshot.trend}
          completedCount={snapshot.modules.filter((item) => item.requiredRemaining === 0).length}
          remainingCount={snapshot.modules.filter((item) => item.requiredRemaining > 0).length}
          onPress={() => parentNavigation?.navigate("TrendsTab")}
        />

        <SegmentedControl
          options={[
            { label: "Today", value: "daily" },
            { label: "This Week", value: "weekly" }
          ]}
          value={cadence}
          onChange={setCadence}
          testIDPrefix="seg.dashboard.cadence"
        />

        {showNudge ? (
          <IncompleteBanner
            count={incompleteCount}
            module={snapshot.incompleteModules[0]}
            onPress={() => openQuickLog(snapshot.incompleteModules[0]?.id)}
            title={
              isLateNudge
                ? `${Math.max(1, 24 - currentHour)} hours left to log today`
                : `${incompleteCount} modules need logging`
            }
            subtitle={
              isLateNudge
                ? "Close the loop before the day rolls over."
                : "A quick pulse check now keeps tomorrow lighter."
            }
          />
        ) : incompleteCount === 0 ? (
          <View style={[styles.doneChip, { backgroundColor: palette.successSubtle, borderColor: palette.success }]}>
            <Text style={[styles.doneLabel, { color: palette.success }]}>All done for today</Text>
          </View>
        ) : null}

        {snapshot.modules.map((moduleData, index) => {
          const animation = cardAnimations.current[index] ?? new Animated.Value(1);

          return (
            <Animated.View
              key={moduleData.module.id}
              style={{
                opacity: animation,
                transform: [
                  {
                    translateY: animation.interpolate({
                      inputRange: [0, 1],
                      outputRange: [20, 0]
                    })
                  }
                ]
              }}
            >
              <ModuleCard
                data={moduleData}
                onPress={() => navigation.navigate("ModuleDetail", { moduleId: moduleData.module.id })}
                onLogPress={() => goToLog(moduleData.module.id)}
                onQuickLog={async (fieldId, nextValue) => {
                  try {
                    await quickLog(moduleData.module.id, todayKey, fieldId, nextValue);
                    void triggerNotificationHaptic("success");
                  } catch (error) {
                    void triggerNotificationHaptic("error");
                    Alert.alert("Unable to quick log", error instanceof Error ? error.message : "Try again.");
                  }
                }}
              />
            </Animated.View>
          );
        })}
      </ScreenShell>

      <Pressable
        testID={testIds.dashboard.quickLogFab}
        accessibilityRole="button"
        onPress={() => openQuickLog()}
        style={[
          styles.fab,
          fabShadowStyle,
          {
            backgroundColor: palette.fab,
            bottom: 72 + insets.bottom
          }
        ]}
      >
        <Plus color={palette.fabText} size={24} />
      </Pressable>

      <QuickLogSheet
        visible={quickLogVisible}
        modules={snapshot.modules}
        initialModuleId={quickLogModuleId}
        onClose={() => setQuickLogVisible(false)}
        onSave={async (moduleId, values) => {
          try {
            await Promise.all(values.map((entryValue) => quickLog(moduleId, todayKey, entryValue.fieldId, entryValue.value)));
          } catch (error) {
            Alert.alert("Unable to save quick log", error instanceof Error ? error.message : "Try again.");
          }
        }}
      />

      <StreakMilestoneModal
        visible={Boolean(celebration)}
        moduleName={celebration?.moduleName ?? ""}
        moduleIcon={celebration?.moduleIcon ?? ""}
        streak={celebration?.streak ?? 0}
        onDismiss={() => setCelebration(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1
  },
  doneChip: {
    borderRadius: 18,
    borderWidth: 1,
    alignSelf: "flex-start",
    paddingHorizontal: 14,
    paddingVertical: 10
  },
  doneLabel: {
    ...typography.bodyStrong
  },
  fab: {
    position: "absolute",
    right: 16,
    width: 56,
    height: 56,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center"
  }
});
