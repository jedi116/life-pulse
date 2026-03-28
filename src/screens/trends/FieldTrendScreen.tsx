import React, { useState } from "react";
import { Text } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import { TrendChart } from "../../components/charts/TrendChart";
import { EmptyState } from "../../components/common/EmptyState";
import { ScreenShell } from "../../components/common/ScreenShell";
import { SegmentedControl } from "../../components/common/SegmentedControl";
import { SectionCard } from "../../components/common/SectionCard";
import { useAppContext } from "../../contexts/AppContext";
import { useAppTheme } from "../../hooks/useAppTheme";
import { getTodayKey, rangeStartForPeriod } from "../../lib/dateUtils";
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
  const current = points[points.length - 1]?.value ?? 0;
  const average = points.length > 0 ? points.reduce((sum, point) => sum + point.value, 0) / points.length : 0;

  return (
    <ScreenShell title={field.label} subtitle={`${module.icon} ${module.name}`}>
      <SegmentedControl
        options={[
          { label: "Week", value: "week" },
          { label: "Month", value: "month" },
          { label: "3 Months", value: "quarter" },
          { label: "Year", value: "year" }
        ]}
        value={period}
        onChange={setPeriod}
      />

      <TrendChart title={`${field.label} trend`} points={points} color={module.color} />

      <SectionCard>
        <Text style={{ color: palette.text, fontSize: 18, fontWeight: "800" }}>Snapshot</Text>
        <Text style={{ color: palette.textMuted, fontSize: 14 }}>Current: {Math.round(current)}</Text>
        <Text style={{ color: palette.textMuted, fontSize: 14 }}>Average: {Math.round(average)}</Text>
      </SectionCard>
    </ScreenShell>
  );
}
