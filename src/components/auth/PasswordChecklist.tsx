import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { useAppTheme } from "../../hooks/useAppTheme";
import { typography } from "../../lib/typography";

type PasswordRuleKey =
  | "min_length"
  | "require_lowercase"
  | "require_uppercase"
  | "require_numbers"
  | "require_special_char";

interface PasswordChecklistProps {
  password: string;
  failedRules?: PasswordRuleKey[];
}

const PASSWORD_RULES: Array<{
  key: PasswordRuleKey;
  label: string;
  test: (value: string) => boolean;
}> = [
  {
    key: "min_length",
    label: "At least 8 characters",
    test: (value) => value.length >= 8
  },
  {
    key: "require_lowercase",
    label: "One lowercase letter",
    test: (value) => /[a-z]/.test(value)
  },
  {
    key: "require_uppercase",
    label: "One uppercase letter",
    test: (value) => /[A-Z]/.test(value)
  },
  {
    key: "require_numbers",
    label: "One number",
    test: (value) => /\d/.test(value)
  },
  {
    key: "require_special_char",
    label: "One special character",
    test: (value) => /[!"#$%&'()*+,\-./:;<=>?@[\\\]^_`{|}~]/.test(value)
  }
];

export function PasswordChecklist({ password, failedRules = [] }: PasswordChecklistProps) {
  const palette = useAppTheme();
  const failedSet = new Set(failedRules);

  return (
    <View style={[styles.card, { backgroundColor: palette.card, borderColor: palette.border }]}>
      <Text style={[styles.title, { color: palette.text }]}>Password requirements</Text>
      <Text style={[styles.subtitle, { color: palette.textMuted }]}>
        LifePulse checks these with Clerk before we create your account.
      </Text>
      <View style={styles.ruleList}>
        {PASSWORD_RULES.map((rule) => {
          const isEmpty = password.length === 0;
          const failed = failedSet.has(rule.key);
          const passed = !failed && !isEmpty && rule.test(password);
          const bulletColor = failed ? palette.danger : passed ? palette.success : palette.borderHover;
          const textColor = failed ? palette.danger : passed ? palette.text : palette.textMuted;

          return (
            <View key={rule.key} style={styles.ruleRow}>
              <View style={[styles.ruleDot, { backgroundColor: bulletColor }]} />
              <Text style={[styles.ruleLabel, { color: textColor }]}>{rule.label}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    gap: 10
  },
  title: {
    ...typography.bodyStrong
  },
  subtitle: {
    ...typography.caption
  },
  ruleList: {
    gap: 8
  },
  ruleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10
  },
  ruleDot: {
    width: 8,
    height: 8,
    borderRadius: 999
  },
  ruleLabel: {
    ...typography.secondary
  }
});
