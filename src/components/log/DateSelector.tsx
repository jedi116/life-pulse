import React from "react";
import { Lock } from "@tamagui/lucide-icons";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { useAppTheme } from "../../hooks/useAppTheme";
import { formatCalendarLabel, formatDayNumber, getWeekDates, isToday } from "../../lib/dateUtils";
import { testIds } from "../../lib/testIds";

interface DateSelectorProps {
  date: string;
  weekStartsOn: 0 | 1;
  strictMode: boolean;
  isLocked: (date: string) => boolean;
  onSelect: (date: string) => void;
}

export function DateSelector({ date, weekStartsOn, isLocked, onSelect }: DateSelectorProps) {
  const palette = useAppTheme();
  const weekDates = getWeekDates(date, weekStartsOn);

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      <View style={styles.row}>
        {weekDates.map((dateKey) => {
          const selected = dateKey === date;
          const locked = isLocked(dateKey);
          return (
            <Pressable
              key={dateKey}
              testID={testIds.log.datePill(dateKey)}
              disabled={locked}
              onPress={() => onSelect(dateKey)}
              style={[
                styles.pill,
                {
                  backgroundColor: selected ? palette.primary : palette.card,
                  borderColor: selected ? palette.primary : palette.border,
                  opacity: locked ? 0.5 : 1
                }
              ]}
            >
              <Text style={[styles.dayLabel, { color: selected ? "#FFFFFF" : palette.textMuted }]}>{formatCalendarLabel(dateKey)}</Text>
              <Text style={[styles.dayNumber, { color: selected ? "#FFFFFF" : palette.text }]}>{formatDayNumber(dateKey)}</Text>
              {locked ? (
                <Lock color={selected ? "#FFFFFF" : palette.textMuted} size={12} />
              ) : isToday(dateKey) ? (
                <Text style={[styles.todayLabel, { color: selected ? "#E0E7FF" : palette.primary }]}>Today</Text>
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: 10
  },
  pill: {
    width: 72,
    borderRadius: 20,
    borderWidth: 1,
    paddingVertical: 12,
    alignItems: "center",
    gap: 4
  },
  dayLabel: {
    fontSize: 12,
    fontWeight: "700"
  },
  dayNumber: {
    fontSize: 20,
    fontWeight: "800"
  },
  todayLabel: {
    fontSize: 11,
    fontWeight: "700"
  }
});
