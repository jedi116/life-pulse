import React, { useState } from "react";
import { ChevronDown, ChevronUp, Lock } from "@tamagui/lucide-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { useAppTheme } from "../../hooks/useAppTheme";
import { getFieldBaseTestId, testIds } from "../../lib/testIds";
import { getEntryValue, isFieldFilled } from "../../lib/scoring";
import { FieldRenderer } from "../fields/FieldRenderer";
import type { EntryRecord, FieldValue, ModuleConfig } from "../../types";

interface ModuleAccordionProps {
  module: ModuleConfig;
  entry?: EntryRecord;
  locked?: boolean;
  onChange: (fieldId: string, value: FieldValue) => void;
}

export function ModuleAccordion({ module, entry, locked, onChange }: ModuleAccordionProps) {
  const palette = useAppTheme();
  const [expanded, setExpanded] = useState(false);
  const filledCount = module.fields.filter((field) => isFieldFilled(field, getEntryValue(entry, field.id))).length;

  return (
    <View style={[styles.container, { backgroundColor: palette.card, borderColor: palette.border, opacity: locked ? 0.75 : 1 }]}>
      <Pressable testID={testIds.log.moduleAccordion(module)} onPress={() => setExpanded((value) => !value)} style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.icon}>{module.icon}</Text>
          <View style={styles.titleWrap}>
            <Text style={[styles.title, { color: palette.text }]}>{module.name}</Text>
            <Text style={[styles.subtitle, { color: palette.textMuted }]}>
              {filledCount}/{module.fields.length} fields logged
            </Text>
          </View>
        </View>
        <View style={styles.headerRight}>
          {locked ? <Lock color={palette.danger} size={16} /> : null}
          {expanded ? <ChevronUp color={palette.textMuted} size={18} /> : <ChevronDown color={palette.textMuted} size={18} />}
        </View>
      </Pressable>
      {expanded ? (
        <View style={styles.fields}>
          {module.fields
            .slice()
            .sort((left, right) => left.sortOrder - right.sortOrder)
            .map((field) => (
              <FieldRenderer
                key={field.id}
                field={field}
                value={getEntryValue(entry, field.id)}
                disabled={locked}
                testIDBase={getFieldBaseTestId(module.name, field.id)}
                onChange={(value) => onChange(field.id, value)}
              />
            ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 22,
    borderWidth: 1,
    overflow: "hidden"
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 18,
    gap: 12
  },
  headerLeft: {
    flexDirection: "row",
    gap: 12,
    flex: 1
  },
  icon: {
    fontSize: 24
  },
  titleWrap: {
    flex: 1,
    gap: 4
  },
  title: {
    fontSize: 18,
    fontWeight: "800"
  },
  subtitle: {
    fontSize: 13
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10
  },
  fields: {
    paddingHorizontal: 18,
    paddingBottom: 18,
    gap: 12
  }
});
