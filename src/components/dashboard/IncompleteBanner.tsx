import React from "react";
import { AlertCircle } from "@tamagui/lucide-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { useAppTheme } from "../../hooks/useAppTheme";
import { typography } from "../../lib/typography";
import { testIds } from "../../lib/testIds";
import type { ModuleConfig } from "../../types";

interface IncompleteBannerProps {
  count: number;
  module?: ModuleConfig;
  title?: string;
  subtitle?: string;
  onPress: () => void;
}

export function IncompleteBanner({ count, module, title, subtitle, onPress }: IncompleteBannerProps) {
  const palette = useAppTheme();
  const resolvedTitle = title ?? ((count === 1 && module)
    ? `${module.name} still needs logging`
    : `${count} modules need logging`);
  const resolvedSubtitle = subtitle ?? "Tap to jump into today&apos;s log.";

  return (
    <Pressable
      testID={module ? testIds.dashboard.incompleteBanner(module) : undefined}
      onPress={onPress}
      style={[
        styles.banner,
        {
          backgroundColor: palette.secondarySubtle,
          borderColor: palette.border,
          borderLeftColor: palette.secondary
        }
      ]}
    >
      <View style={[styles.iconWrap, { backgroundColor: palette.secondarySubtle }]}>
        <AlertCircle color={palette.secondaryText} size={16} />
      </View>
      <View style={styles.content}>
        <Text style={[styles.title, { color: palette.secondaryText }]}>{resolvedTitle}</Text>
        <Text style={[styles.subtitle, { color: palette.textMuted }]}>{resolvedSubtitle}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  banner: {
    borderRadius: 18,
    borderWidth: 1,
    borderLeftWidth: 3,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 12
  },
  iconWrap: {
    width: 28,
    height: 28,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center"
  },
  content: {
    flex: 1,
    gap: 2
  },
  title: {
    ...typography.bodyStrong
  },
  subtitle: {
    ...typography.caption
  }
});
