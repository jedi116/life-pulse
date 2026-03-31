import React, { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { eachDayOfInterval } from "date-fns";

import { useAppTheme } from "../../hooks/useAppTheme";
import { toDateKey, fromDateKey } from "../../lib/dateUtils";
import { typography } from "../../lib/typography";
import { withAlpha } from "../../lib/theme";
import type { TrendPoint } from "../../types";

interface ContributionGridProps {
  title?: string;
  points: TrendPoint[];
  color: string;
  startDate: string;
  endDate: string;
}

export function ContributionGrid({ title, points, color, startDate, endDate }: ContributionGridProps) {
  const palette = useAppTheme();
  const pointMap = useMemo(() => new Map(points.map((point) => [point.date, point.value])), [points]);
  const dates = useMemo(
    () => eachDayOfInterval({ start: fromDateKey(startDate), end: fromDateKey(endDate) }).map(toDateKey),
    [endDate, startDate]
  );

  const weeks = useMemo(() => {
    const columns: string[][] = [];

    dates.forEach((date, index) => {
      const weekIndex = Math.floor(index / 7);
      if (!columns[weekIndex]) {
        columns[weekIndex] = [];
      }

      columns[weekIndex].push(date);
    });

    return columns;
  }, [dates]);

  const getCellColor = (value: number | undefined) => {
    if (!value || value <= 0) {
      return palette.scoreRingTrack;
    }

    if (value < 35) {
      return withAlpha(color, 0.18);
    }

    if (value < 65) {
      return withAlpha(color, 0.38);
    }

    if (value < 85) {
      return withAlpha(color, 0.62);
    }

    return color;
  };

  return (
    <View style={styles.container}>
      {title ? <Text style={[styles.title, { color: palette.text }]}>{title}</Text> : null}
      <View style={styles.grid}>
        {weeks.map((week, weekIndex) => (
          <View key={`${week[0] ?? weekIndex}`} style={styles.column}>
            {week.map((date) => (
              <View
                key={date}
                style={[
                  styles.cell,
                  {
                    backgroundColor: getCellColor(pointMap.get(date)),
                    borderColor: palette.border
                  }
                ]}
              />
            ))}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 10
  },
  title: {
    ...typography.secondaryStrong
  },
  grid: {
    flexDirection: "row",
    gap: 4
  },
  column: {
    gap: 4
  },
  cell: {
    width: 14,
    height: 14,
    borderRadius: 4,
    borderWidth: 1
  }
});
