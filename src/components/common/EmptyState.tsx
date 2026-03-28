import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { useAppTheme } from "../../hooks/useAppTheme";

interface EmptyStateProps {
  title: string;
  description: string;
}

export function EmptyState({ title, description }: EmptyStateProps) {
  const palette = useAppTheme();

  return (
    <View style={[styles.container, { borderColor: palette.border, backgroundColor: palette.card }]}>
      <Text style={[styles.title, { color: palette.text }]}>{title}</Text>
      <Text style={[styles.description, { color: palette.textMuted }]}>{description}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 18,
    gap: 6
  },
  title: {
    fontSize: 18,
    fontWeight: "800"
  },
  description: {
    fontSize: 14,
    lineHeight: 20
  }
});

