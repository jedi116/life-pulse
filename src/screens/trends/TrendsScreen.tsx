import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import { ContributionGrid } from "../../components/charts/ContributionGrid";
import { SparklineCard } from "../../components/charts/SparklineCard";
import { TrendChart } from "../../components/charts/TrendChart";
import { ChoiceChip } from "../../components/common/ChoiceChip";
import { ScreenShell } from "../../components/common/ScreenShell";
import { SegmentedControl } from "../../components/common/SegmentedControl";
import { SectionCard } from "../../components/common/SectionCard";
import { useAppContext } from "../../contexts/AppContext";
import { useAppTheme } from "../../hooks/useAppTheme";
import { useRefreshFeedback } from "../../hooks/useRefreshFeedback";
import { getModuleAccentColor } from "../../lib/theme";
import { typography } from "../../lib/typography";
import { getTodayKey, rangeStartForPeriod } from "../../lib/dateUtils";
import { testIds } from "../../lib/testIds";
import type { AppPeriod } from "../../types";
import type { TrendsStackParamList } from "../../types/navigation";

type Props = NativeStackScreenProps<TrendsStackParamList, "Trends">;

export function TrendsScreen({ navigation }: Props) {
  const palette = useAppTheme();
  const { modules, user, getLifeTrendData, getModuleTrendData, getDashboardData } = useAppContext();
  const [period, setPeriod] = useState<AppPeriod>("month");
  const [cadence, setCadence] = useState<"daily" | "weekly">("daily");
  const { refreshing, onRefresh } = useRefreshFeedback();
  const today = getTodayKey();
  const startDate = rangeStartForPeriod(period, today);
  const lifeTrend = getLifeTrendData(cadence, startDate, today);
  const snapshot = getDashboardData("daily", today);
  const activeModules = modules.filter((module) => module.isActive);

  return (
    <ScreenShell
      testID={testIds.screen.trends}
      title="Trends"
      subtitle="See momentum, weak spots, and streaks over time."
      refreshing={refreshing}
      onRefresh={onRefresh}
      refreshLabel="Refreshing trend lines"
    >
      <SegmentedControl
        options={[
          { label: "Daily", value: "daily" },
          { label: "Weekly", value: "weekly" }
        ]}
        value={cadence}
        onChange={setCadence}
        testIDPrefix="seg.trends.cadence"
      />

      <View style={styles.periodWrap}>
        {(["week", "month", "quarter", "year"] as AppPeriod[]).map((option) => (
          <ChoiceChip
            key={option}
            label={option === "quarter" ? "3 Months" : option[0].toUpperCase() + option.slice(1)}
            testID={testIds.trends.period(option)}
            selected={period === option}
            onPress={() => setPeriod(option)}
          />
        ))}
      </View>

      <TrendChart title="Life Score Trend" points={lifeTrend} color={palette.primary} />

      <SectionCard>
        <ContributionGrid
          title="Consistency map"
          points={getLifeTrendData("daily", rangeStartForPeriod("quarter", today), today)}
          color={palette.primary}
          startDate={rangeStartForPeriod("quarter", today)}
          endDate={today}
        />
      </SectionCard>

      {activeModules.map((module) => {
        const points = getModuleTrendData(module.id, cadence, startDate, today);
        const dailyPoints = getModuleTrendData(module.id, "daily", rangeStartForPeriod("quarter", today), today);
        const numericFields = module.fields.filter((field) =>
          ["number", "duration", "counter", "percentage", "rating", "time_of_day"].includes(field.type)
        );
        const accentColor = getModuleAccentColor(module.name, palette, module.color);

        return (
          <SectionCard key={module.id}>
            <SparklineCard
              title={`${module.icon} ${module.name}`}
              valueLabel={`${Math.round(points[points.length - 1]?.value ?? 0)}% current`}
              points={points}
              color={accentColor}
            />
            <ContributionGrid
              title="Last 12 weeks"
              points={dailyPoints}
              color={accentColor}
              startDate={rangeStartForPeriod("quarter", today)}
              endDate={today}
            />
            {numericFields.length > 0 ? (
              <View style={styles.fieldChipWrap}>
                {numericFields.map((field) => (
                  <ChoiceChip
                    key={field.id}
                    label={field.label}
                    testID={testIds.trends.fieldChip(module, field.id)}
                    onPress={() => navigation.navigate("FieldTrend", { moduleId: module.id, fieldId: field.id })}
                  />
                ))}
              </View>
            ) : null}
          </SectionCard>
        );
      })}

      <SectionCard>
        <Text style={[styles.sectionTitle, { color: palette.text }]}>Streaks Overview</Text>
        {snapshot.modules.map((item) => (
          <Text key={item.module.id} style={[styles.streakText, { color: palette.text }]}>
            {item.module.icon} {item.module.name}: {item.streak.currentStreak} days (longest {item.streak.longestStreak})
          </Text>
        ))}
      </SectionCard>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  periodWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10
  },
  fieldChipWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10
  },
  sectionTitle: {
    ...typography.sectionTitle
  },
  streakText: {
    ...typography.body
  }
});
