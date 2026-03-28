import React from "react";
import { AlertCircle } from "@tamagui/lucide-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { useAppTheme } from "../../hooks/useAppTheme";
import type { ModuleConfig } from "../../types";

interface IncompleteBannerProps {
  module: ModuleConfig;
  onPress: () => void;
}

export function IncompleteBanner({ module, onPress }: IncompleteBannerProps) {
  const palette = useAppTheme();

  return (
    <Pressable onPress={onPress} style={[styles.banner, { backgroundColor: palette.warning }]}>
      <View style={styles.iconWrap}>
        <AlertCircle color="#FFFFFF" size={18} />
      </View>
      <View style={styles.content}>
        <Text style={styles.title}>You haven&apos;t fully logged {module.name} today.</Text>
        <Text style={styles.subtitle}>Tap to finish the required fields.</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  banner: {
    borderRadius: 20,
    padding: 16,
    flexDirection: "row",
    gap: 12
  },
  iconWrap: {
    paddingTop: 2
  },
  content: {
    flex: 1,
    gap: 4
  },
  title: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800"
  },
  subtitle: {
    color: "#FFFBEB",
    fontSize: 13,
    lineHeight: 18
  }
});

