import React, { useEffect, useMemo, useState } from "react";
import { StyleSheet, TextInput, View } from "react-native";

import { useAppTheme } from "../../hooks/useAppTheme";
import { makeTestId } from "../../lib/testIds";
import { FieldFrame } from "./FieldFrame";
import type { ModuleField } from "../../types";

interface DurationFieldProps {
  field: ModuleField;
  value: number | undefined;
  onChange: (value: number | undefined) => void;
  disabled?: boolean;
  testIDBase?: string;
}

export function DurationField({ field, value, onChange, disabled, testIDBase }: DurationFieldProps) {
  const palette = useAppTheme();
  const [activeInput, setActiveInput] = useState<"hours" | "minutes" | null>(null);
  const derivedHoursText = useMemo(() => (value === undefined ? "" : String(Math.floor(value / 60))), [value]);
  const derivedMinutesText = useMemo(() => (value === undefined ? "" : String(value % 60)), [value]);
  const [hoursText, setHoursText] = useState(derivedHoursText);
  const [minutesText, setMinutesText] = useState(derivedMinutesText);

  useEffect(() => {
    const shouldPreserveBlankHours = hoursText === "" && derivedHoursText === "0";
    const shouldPreserveBlankMinutes = minutesText === "" && derivedMinutesText === "0";

    if (activeInput !== "hours" && !shouldPreserveBlankHours && hoursText !== derivedHoursText) {
      setHoursText(derivedHoursText);
    }

    if (activeInput !== "minutes" && !shouldPreserveBlankMinutes && minutesText !== derivedMinutesText) {
      setMinutesText(derivedMinutesText);
    }
  }, [activeInput, derivedHoursText, derivedMinutesText, hoursText, minutesText]);

  const updateDuration = (nextHours: number | undefined, nextMinutes: number | undefined) => {
    if (nextHours === undefined && nextMinutes === undefined) {
      onChange(undefined);
      return;
    }

    onChange(((nextHours ?? 0) * 60) + (nextMinutes ?? 0));
  };

  const parseSegment = (text: string) => {
    if (text.length === 0) {
      return undefined;
    }

    const parsed = Number(text);
    return Number.isNaN(parsed) ? undefined : parsed;
  };

  return (
    <FieldFrame field={field} testID={testIDBase}>
      <View style={styles.row}>
        <TextInput
          testID={testIDBase ? makeTestId(testIDBase, "hours") : undefined}
          editable={!disabled}
          keyboardType="number-pad"
          value={hoursText}
          onFocus={() => setActiveInput("hours")}
          onBlur={() => setActiveInput(null)}
          onChangeText={(text) => {
            setHoursText(text);
            updateDuration(parseSegment(text), parseSegment(minutesText));
          }}
          placeholder="Hours"
          placeholderTextColor={palette.textMuted}
          style={[
            styles.input,
            {
              borderColor: palette.border,
              backgroundColor: palette.badge,
              color: palette.text
            }
          ]}
        />
        <TextInput
          testID={testIDBase ? makeTestId(testIDBase, "minutes") : undefined}
          editable={!disabled}
          keyboardType="number-pad"
          value={minutesText}
          onFocus={() => setActiveInput("minutes")}
          onBlur={() => setActiveInput(null)}
          onChangeText={(text) => {
            setMinutesText(text);
            updateDuration(parseSegment(hoursText), parseSegment(text));
          }}
          placeholder="Minutes"
          placeholderTextColor={palette.textMuted}
          style={[
            styles.input,
            {
              borderColor: palette.border,
              backgroundColor: palette.badge,
              color: palette.text
            }
          ]}
        />
      </View>
    </FieldFrame>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: 10
  },
  input: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16
  }
});
