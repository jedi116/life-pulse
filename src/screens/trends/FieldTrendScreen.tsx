import React, { useState } from "react";
import { Text } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import { ContributionGrid } from "../../components/charts/ContributionGrid";
import { TrendChart } from "../../components/charts/TrendChart";
import { EmptyState } from "../../components/common/EmptyState";
import { ScreenShell } from "../../components/common/ScreenShell";
import { SegmentedControl } from "../../components/common/SegmentedControl";
import { SectionCard } from "../../components/common/SectionCard";
import { useAppContext } from "../../contexts/AppContext";
import { useAppTheme } from "../../hooks/useAppTheme";
import { getModuleAccentColor } from "../../lib/theme";
import { typography } from "../../lib/typography";
import { getTodayKey, rangeStartForPeriod } from "../../lib/dateUtils";
import { testIds } from "../../lib/testIds";
import type { AppPeriod } from "../../types";
import type { TrendsStackParamList } from "../../types/navigation";

type Props = NativeStackScreenProps<TrendsStackParamList, "FieldTrend">;

export function FieldTrendScreen({ route }: Props) {
  const palette = useAppTheme();
  const { modules, getFieldTrendData } = useAppContext();
  const [period, setPeriod] = useState<AppPeriod>("month");
  const module = modules.find((item) => item.id === route.params.moduleId);
  const field = module?.fields.find((item) => item.id === route.params.fieldId);

  if (!module || !field) {
    return (
      <ScreenShell title="Field Trend">
        <EmptyState title="Field not found" description="Choose a different module or field from the Trends tab." />
      </ScreenShell>
    );
  }

  const today = getTodayKey();
  const points = getFieldTrendData(module.id, field.id, rangeStartForPeriod(period, today), today).map((point) => ({
    date: point.date,
    value: point.value
  }));
  const longRangeStart = rangeStartForPeriod("quarter", today);
  const contributionPoints = getFieldTrendData(module.id, field.id, longRangeStart, today).map((point) => ({
    date: point.date,
    value: point.value
  }));
  const current = points[points.length - 1]?.value ?? 0;
  const average = points.length > 0 ? points.reduce((sum, point) => sum + point.value, 0) / points.length : 0;
  const accentColor = getModuleAccentColor(module.name, palette, module.color);

  return (
    <ScreenShell testID={testIds.screen.fieldTrend} title={field.label} subtitle={`${module.icon} ${module.name}`}>
      <SegmentedControl
        options={[
          { label: "Week", value: "week" },
          { label: "Month", value: "month" },
          { label: "3 Months", value: "quarter" },
          { label: "Year", value: "year" }
        ]}
        value={period}
        onChange={setPeriod}
        testIDPrefix="seg.field_trend.period"
      />

      <TrendChart title={`${field.label} trend`} points={points} color={accentColor} />

      <SectionCard>
        <ContributionGrid
          title="Field consistency"
          points={contributionPoints}
          color={accentColor}
          startDate={longRangeStart}
          endDate={today}
        />
      </SectionCard>

      <SectionCard>
        <Text style={{ color: palette.text, ...typography.sectionTitle }}>Snapshot</Text>
        <Text style={{ color: palette.textMuted, ...typography.body }}>Current: {Math.round(current)}</Text>
        <Text style={{ color: palette.textMuted, ...typography.body }}>Average: {Math.round(average)}</Text>
      </SectionCard>
    </ScreenShell>
  );
}
