import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import { ScreenShell } from "../../components/common/ScreenShell";
import { SectionCard } from "../../components/common/SectionCard";
import { DateSelector } from "../../components/log/DateSelector";
import { ModuleAccordion } from "../../components/log/ModuleAccordion";
import { SaveIndicator } from "../../components/log/SaveIndicator";
import { useAppContext } from "../../contexts/AppContext";
import { useAppTheme } from "../../hooks/useAppTheme";
import { useRefreshFeedback } from "../../hooks/useRefreshFeedback";
import { formatFullDate, getTodayKey, isDateLocked } from "../../lib/dateUtils";
import { testIds } from "../../lib/testIds";
import { getEntryValue } from "../../lib/scoring";
import { triggerNotificationHaptic } from "../../services/haptics";
import type { LogStackParamList } from "../../types/navigation";
import type { EntryRecord, FieldType, FieldValue, SaveState } from "../../types";

type Props = NativeStackScreenProps<LogStackParamList, "Log">;

type DraftValuesByEntry = Record<string, Record<string, FieldValue>>;

const DEFERRED_SAVE_FIELD_TYPES = new Set<FieldType>(["number", "duration", "text", "time_of_day", "percentage"]);

function getDraftKey(moduleId: string, date: string) {
  return `${moduleId}::${date}`;
}

function areFieldValuesEqual(left: FieldValue, right: FieldValue) {
  if (Array.isArray(left) && Array.isArray(right)) {
    return left.length === right.length && left.every((value, index) => value === right[index]);
  }

  return left === right;
}

export function LogScreen({ route }: Props) {
  const palette = useAppTheme();
  const { user, modules, entries, upsertEntry, getDashboardData, isOnline } = useAppContext();
  const [date, setDate] = useState(route.params?.date ?? getTodayKey());
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [draftValuesByEntry, setDraftValuesByEntry] = useState<DraftValuesByEntry>({});
  const { refreshing, onRefresh } = useRefreshFeedback();
  const saveTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const saveRequestVersionRef = useRef<Record<string, number>>({});
  const pendingSaveKeysRef = useRef(new Set<string>());
  const isMountedRef = useRef(true);

  useEffect(() => () => {
    isMountedRef.current = false;
  }, []);

  useEffect(() => {
    if (route.params?.date) {
      setDate(route.params.date);
    }
  }, [route.params?.date]);

  useEffect(() => {
    setDraftValuesByEntry((current) => {
      let changed = false;
      const next: DraftValuesByEntry = {};

      Object.entries(current).forEach(([draftKey, draftValues]) => {
        const [moduleId, draftDate] = draftKey.split("::");
        const liveEntry = entries.find((item) => item.moduleId === moduleId && item.date === draftDate);
        const remainingDrafts = Object.fromEntries(
          Object.entries(draftValues).filter(([fieldId, draftValue]) => !areFieldValuesEqual(getEntryValue(liveEntry, fieldId), draftValue))
        );

        if (Object.keys(remainingDrafts).length > 0) {
          next[draftKey] = remainingDrafts;
        }

        if (Object.keys(remainingDrafts).length !== Object.keys(draftValues).length) {
          changed = true;
        }
      });

      return changed ? next : current;
    });
  }, [entries]);

  const activeModules = modules.filter((module) => module.isActive);
  const summary = getDashboardData("daily", date);

  const entriesByModule = useMemo(() => {
    const map = new Map<string, EntryRecord | undefined>();

    activeModules.forEach((module) => {
      const entry = entries.find((item) => item.moduleId === module.id && item.date === date);
      const draftValues = draftValuesByEntry[getDraftKey(module.id, date)];

      if (!draftValues || Object.keys(draftValues).length === 0) {
        map.set(module.id, entry);
        return;
      }

      const mergedValueMap = new Map((entry?.values ?? []).map((item) => [item.fieldId, item.value]));
      Object.entries(draftValues).forEach(([fieldId, value]) => {
        mergedValueMap.set(fieldId, value);
      });

      map.set(module.id, {
        id: entry?.id ?? `draft_${module.id}_${date}`,
        userId: entry?.userId ?? user?.id ?? "draft",
        moduleId: module.id,
        date,
        values: Array.from(mergedValueMap.entries()).map(([fieldId, value]) => ({ fieldId, value })),
        isComplete: entry?.isComplete ?? false,
        updatedAt: entry?.updatedAt ?? ""
      });
    });

    return map;
  }, [activeModules, date, draftValuesByEntry, entries, user?.id]);

  const persistFieldChange = useCallback(
    async (moduleId: string, fieldId: string, value: FieldValue, draftKey: string, saveKey: string, requestVersion: number) => {
      try {
        await upsertEntry(moduleId, date, [{ fieldId, value }]);

        if (!isMountedRef.current || saveRequestVersionRef.current[saveKey] !== requestVersion) {
          return;
        }

        pendingSaveKeysRef.current.delete(saveKey);
        setSaveState(pendingSaveKeysRef.current.size === 0 ? (isOnline ? "saved" : "offline") : (isOnline ? "saving" : "offline"));
        void triggerNotificationHaptic("success");
      } catch (error) {
        if (!isMountedRef.current || saveRequestVersionRef.current[saveKey] !== requestVersion) {
          return;
        }

        pendingSaveKeysRef.current.delete(saveKey);

        setDraftValuesByEntry((current) => {
          const draft = current[draftKey];
          if (!draft || !(fieldId in draft)) {
            return current;
          }

          const nextDraft = { ...draft };
          delete nextDraft[fieldId];

          if (Object.keys(nextDraft).length === 0) {
            const next = { ...current };
            delete next[draftKey];
            return next;
          }

          return {
            ...current,
            [draftKey]: nextDraft
          };
        });
        setSaveState(pendingSaveKeysRef.current.size === 0 ? "idle" : (isOnline ? "saving" : "offline"));
        void triggerNotificationHaptic("error");
        Alert.alert("Unable to save entry", error instanceof Error ? error.message : "Try again.");
      }
    },
    [date, isOnline, upsertEntry]
  );

  const handleFieldChange = useCallback(
    (moduleId: string, fieldId: string, fieldType: FieldType, value: FieldValue) => {
      const draftKey = getDraftKey(moduleId, date);
      const saveKey = `${draftKey}::${fieldId}`;
      const requestVersion = (saveRequestVersionRef.current[saveKey] ?? 0) + 1;

      saveRequestVersionRef.current[saveKey] = requestVersion;
      pendingSaveKeysRef.current.add(saveKey);
      setDraftValuesByEntry((current) => ({
        ...current,
        [draftKey]: {
          ...(current[draftKey] ?? {}),
          [fieldId]: value
        }
      }));
      setSaveState(isOnline ? "saving" : "offline");

      if (saveTimersRef.current[saveKey]) {
        clearTimeout(saveTimersRef.current[saveKey]);
        delete saveTimersRef.current[saveKey];
      }

      const submit = () => {
        delete saveTimersRef.current[saveKey];
        void persistFieldChange(moduleId, fieldId, value, draftKey, saveKey, requestVersion);
      };

      if (DEFERRED_SAVE_FIELD_TYPES.has(fieldType)) {
        saveTimersRef.current[saveKey] = setTimeout(submit, 350);
        return;
      }

      submit();
    },
    [date, isOnline, persistFieldChange]
  );

  return (
    <ScreenShell
      testID={testIds.screen.log}
      title="Daily Log"
      subtitle={formatFullDate(date)}
      refreshing={refreshing}
      onRefresh={onRefresh}
      refreshLabel="Refreshing your daily log"
    >
      <DateSelector
        date={date}
        weekStartsOn={user?.settings.weekStartDay ?? 1}
        strictMode={user?.settings.strictMode ?? true}
        isLocked={(dateKey) => isDateLocked(dateKey, user?.settings.strictMode ?? true)}
        onSelect={setDate}
      />

      <SaveIndicator state={saveState === "saved" && !isOnline ? "offline" : saveState} />

      {activeModules.map((module) => {
        const entry = entriesByModule.get(module.id);
        return (
          <ModuleAccordion
            key={module.id}
            module={module}
            entry={entry}
            locked={isDateLocked(date, user?.settings.strictMode ?? true)}
            onChange={(fieldId, value) => {
              const field = module.fields.find((item) => item.id === fieldId);
              if (!field) {
                return;
              }

              handleFieldChange(module.id, fieldId, field.type, value);
            }}
          />
        );
      })}

      <SectionCard testID={testIds.log.summary}>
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
