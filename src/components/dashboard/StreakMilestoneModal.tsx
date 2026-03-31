import React from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";

import { useAppTheme } from "../../hooks/useAppTheme";
import { typography } from "../../lib/typography";

interface StreakMilestoneModalProps {
  visible: boolean;
  moduleName: string;
  moduleIcon: string;
  streak: number;
  onDismiss: () => void;
}

export function StreakMilestoneModal({
  visible,
  moduleName,
  moduleIcon,
  streak,
  onDismiss
}: StreakMilestoneModalProps) {
  const palette = useAppTheme();

  return (
    <Modal transparent animationType="fade" visible={visible} onRequestClose={onDismiss}>
      <Pressable style={styles.scrim} onPress={onDismiss}>
        <View style={[styles.card, { backgroundColor: palette.card, borderColor: palette.border }]}>
          <Text style={styles.icon}>{moduleIcon}</Text>
          <Text style={[styles.title, { color: palette.text }]}>{streak}-day streak</Text>
          <Text style={[styles.subtitle, { color: palette.textMuted }]}>
            {moduleName} is building real momentum.
          </Text>
          <View style={[styles.badge, { backgroundColor: palette.warningSubtle, borderColor: palette.warning }]}>
            <Text style={[styles.badgeText, { color: palette.streak }]}>Keep the fire going</Text>
          </View>
        </View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.34)",
    alignItems: "center",
    justifyContent: "center",
    padding: 24
  },
  card: {
    width: "100%",
    maxWidth: 360,
    borderRadius: 28,
    borderWidth: 1,
    padding: 24,
    gap: 12,
    alignItems: "center"
  },
  icon: {
    fontSize: 40
  },
  title: {
    ...typography.heroNumber,
    fontSize: 32,
    lineHeight: 36
  },
  subtitle: {
    ...typography.body,
    textAlign: "center"
  },
  badge: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10
  },
  badgeText: {
    ...typography.bodyStrong
  }
});
