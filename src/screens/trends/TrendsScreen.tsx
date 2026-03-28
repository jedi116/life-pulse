import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import { SparklineCard } from "../../components/charts/SparklineCard";
import { TrendChart } from "../../components/charts/TrendChart";
import { ChoiceChip } from "../../components/common/ChoiceChip";
import { ScreenShell } from "../../components/common/ScreenShell";
import { SegmentedControl } from "../../components/common/SegmentedControl";
import { SectionCard } from "../../components/common/SectionCard";
import { useAppContext } from "../../contexts/AppContext";
import { useAppTheme } from "../../hooks/useAppTheme";
import { getTodayKey, rangeStartForPeriod } from "../../lib/dateUtils";
import type { AppPeriod } from "../../types";
import type { TrendsStackParamList } from "../../types/navigation";

type Props = NativeStackScreenProps<TrendsStackParamList, "Trends">;

export function TrendsScreen({ navigation }: Props) {
  const palette = useAppTheme();
  const { modules, user, getLifeTrendData, getModuleTrendData, getDashboardData } = useAppContext();
  const [period, setPeriod] = useState<AppPeriod>("month");
  const [cadence, setCadence] = useState<"daily" | "weekly">("daily");
  const today = getTodayKey();
  const startDate = rangeStartForPeriod(period, today);
  const lifeTrend = getLifeTrendData(cadence, startDate, today);
  const snapshot = getDashboardData("daily", today);
  const activeModules = modules.filter((module) => module.isActive);

  return (
    <ScreenShell title="Trends" subtitle="See momentum, weak spots, and streaks over time.">
      <SegmentedControl
        options={[
          { label: "Daily", value: "daily" },
          { label: "Weekly", value: "weekly" }
        ]}
        value={cadence}
        onChange={setCadence}
      />

      <View style={styles.periodWrap}>
        {(["week", "month", "quarter", "year"] as AppPeriod[]).map((option) => (
          <ChoiceChip
            key={option}
            label={option === "quarter" ? "3 Months" : option[0].toUpperCase() + option.slice(1)}
            selected={period === option}
            onPress={() => setPeriod(option)}
          />
        ))}
      </View>

      <TrendChart title="Life Score Trend" points={lifeTrend} color={palette.primary} />

      {activeModules.map((module) => {
        const points = getModuleTrendData(module.id, cadence, startDate, today);
        const numericFields = module.fields.filter((field) =>
          ["number", "duration", "counter", "percentage", "rating", "time_of_day"].includes(field.type)
        );

        return (
          <SectionCard key={module.id}>
            <SparklineCard
              title={`${module.icon} ${module.name}`}
              valueLabel={`${Math.round(points[points.length - 1]?.value ?? 0)}% current`}
              points={points}
              color={module.color}
            />
            {numericFields.length > 0 ? (
              <View style={styles.fieldChipWrap}>
                {numericFields.map((field) => (
                  <ChoiceChip
                    key={field.id}
                    label={field.label}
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
    fontSize: 18,
    fontWeight: "800"
  },
  streakText: {
    fontSize: 14,
    lineHeight: 22
  }
});

