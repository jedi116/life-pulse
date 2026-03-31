import React from "react";
import { Image, StyleSheet, Text, View, type ImageSourcePropType, type ImageStyle, type ViewStyle } from "react-native";

import { useAppTheme } from "../../hooks/useAppTheme";
import { typography } from "../../lib/typography";

const logoSources: Record<"warm_paper" | "warm_espresso" | "neon_minimal", ImageSourcePropType> = {
  warm_paper: require("../../../assets/lifepulse-appicon-warm-paper.png"),
  warm_espresso: require("../../../assets/lifepulse-appicon-warm-espresso.png"),
  neon_minimal: require("../../../assets/lifepulse-appicon-neon-minimal.png")
};

interface BrandLogoProps {
  size?: number;
  showWordmark?: boolean;
  compact?: boolean;
  style?: ViewStyle;
}

export function BrandLogo({ size = 56, showWordmark = true, compact = false, style }: BrandLogoProps) {
  const palette = useAppTheme();
  const source = logoSources[palette.name];
  const imageStyle: ImageStyle = {
    width: size,
    height: size,
    borderRadius: Math.round(size * 0.22)
  };

  return (
    <View style={[styles.wrap, compact ? styles.compactWrap : styles.defaultWrap, style]}>
      <Image source={source} resizeMode="contain" style={imageStyle} />
      {showWordmark ? (
        <View style={styles.copy}>
          <Text style={[compact ? styles.compactWordmark : styles.wordmark, { color: palette.text }]}>LifePulse</Text>
          {!compact ? (
            <Text style={[styles.tagline, { color: palette.textMuted }]}>Track your real momentum across life areas.</Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: "center"
  },
  defaultWrap: {
    flexDirection: "row",
    gap: 14
  },
  compactWrap: {
    flexDirection: "row",
    gap: 10
  },
  copy: {
    flexShrink: 1,
    gap: 2
  },
  wordmark: {
    ...typography.sectionTitle
  },
  compactWordmark: {
    ...typography.secondaryStrong
  },
  tagline: {
    ...typography.caption
  }
});
