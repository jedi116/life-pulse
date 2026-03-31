import React, { useEffect, useMemo, useRef } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";

import { useAppTheme } from "../../hooks/useAppTheme";
import { getModuleAccentColor, withAlpha } from "../../lib/theme";
import { typography } from "../../lib/typography";

interface OnboardingSceneProps {
  variant: "pulse" | "quick_log" | "trends";
  compact?: boolean;
}

export function OnboardingScene({ variant, compact = false }: OnboardingSceneProps) {
  if (variant === "quick_log") {
    return <QuickLogScene compact={compact} />;
  }

  if (variant === "trends") {
    return <TrendsScene compact={compact} />;
  }

  return <PulseScene compact={compact} />;
}

function PulseScene({ compact = false }: { compact?: boolean }) {
  const palette = useAppTheme();
  const halo = useRef(new Animated.Value(0)).current;
  const orbit = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const haloAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(halo, {
          toValue: 1,
          duration: 1800,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true
        }),
        Animated.timing(halo, {
          toValue: 0,
          duration: 1800,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true
        })
      ])
    );

    const orbitAnimation = Animated.loop(
      Animated.timing(orbit, {
        toValue: 1,
        duration: 10000,
        easing: Easing.linear,
        useNativeDriver: true
      })
    );

    haloAnimation.start();
    orbitAnimation.start();

    return () => {
      haloAnimation.stop();
      orbitAnimation.stop();
      halo.setValue(0);
      orbit.setValue(0);
    };
  }, [halo, orbit]);

  const orbitStyle = useMemo(
    () => ({
      transform: [
        {
          rotate: orbit.interpolate({
            inputRange: [0, 1],
            outputRange: ["0deg", "360deg"]
          })
        }
      ]
    }),
    [orbit]
  );

  const haloStyle = useMemo(
    () => ({
      opacity: halo.interpolate({
        inputRange: [0, 1],
        outputRange: [0.35, 0.9]
      }),
      transform: [
        {
          scale: halo.interpolate({
            inputRange: [0, 1],
            outputRange: [0.95, 1.08]
          })
        }
      ]
    }),
    [halo]
  );

  const modules = [
    { label: "Fitness", accent: getModuleAccentColor("Fitness & Body", palette) },
    { label: "Knowledge", accent: getModuleAccentColor("Knowledge & Skills", palette) },
    { label: "Spirit", accent: getModuleAccentColor("Spiritual Life", palette) }
  ];

  return (
    <View
      style={[
        styles.sceneFrame,
        compact ? styles.sceneFrameCompact : null,
        { backgroundColor: palette.backgroundSecondary, borderColor: palette.border }
      ]}
    >
      <Animated.View
        style={[
          styles.sceneGlow,
          haloStyle,
          {
            backgroundColor: withAlpha(palette.primary, 0.18)
          }
        ]}
      />
      <View style={[styles.pulseCenterWrap, compact ? styles.pulseCenterWrapCompact : null]}>
        <Animated.View style={[styles.pulseOrbitLayer, compact ? styles.pulseOrbitLayerCompact : null, orbitStyle]}>
          <View style={[styles.orbitChip, styles.orbitChipTop, { backgroundColor: withAlpha(modules[0].accent, 0.15), borderColor: withAlpha(modules[0].accent, 0.3) }]}>
            <Text style={[styles.orbitChipLabel, { color: modules[0].accent }]}>{modules[0].label}</Text>
          </View>
          <View style={[styles.orbitChip, styles.orbitChipLeft, { backgroundColor: withAlpha(modules[1].accent, 0.15), borderColor: withAlpha(modules[1].accent, 0.3) }]}>
            <Text style={[styles.orbitChipLabel, { color: modules[1].accent }]}>{modules[1].label}</Text>
          </View>
          <View style={[styles.orbitChip, styles.orbitChipRight, { backgroundColor: withAlpha(modules[2].accent, 0.15), borderColor: withAlpha(modules[2].accent, 0.3) }]}>
            <Text style={[styles.orbitChipLabel, { color: modules[2].accent }]}>{modules[2].label}</Text>
          </View>
        </Animated.View>

        <View style={[styles.pulseRingOuter, compact ? styles.pulseRingOuterCompact : null, { borderColor: palette.scoreRingTrack }]}>
          <View style={[styles.pulseRingArcPrimary, { borderColor: palette.primary }]} />
          <View style={[styles.pulseRingArcSecondary, { borderColor: palette.secondary }]} />
          <View style={[styles.pulseCenterCard, compact ? styles.pulseCenterCardCompact : null, { backgroundColor: palette.card, borderColor: palette.border }]}>
            <Text style={[styles.pulseValue, { color: palette.text }]}>72</Text>
            <Text style={[styles.pulseLabel, { color: palette.textMuted }]}>life score</Text>
          </View>
        </View>
      </View>

      <View style={styles.sceneFooter}>
        <View style={[styles.scenePill, { backgroundColor: palette.card, borderColor: palette.border }]}>
          <Text style={[styles.scenePillLabel, { color: palette.success }]}>4 done</Text>
        </View>
        <Text style={[styles.sceneFooterText, { color: palette.textMuted }]}>8 more to go</Text>
      </View>
    </View>
  );
}

function QuickLogScene({ compact = false }: { compact?: boolean }) {
  const palette = useAppTheme();
  const sheetFloat = useRef(new Animated.Value(0)).current;
  const pillPulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const floatAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(sheetFloat, {
          toValue: 1,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true
        }),
        Animated.timing(sheetFloat, {
          toValue: 0,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true
        })
      ])
    );

    const pulseAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(pillPulse, {
          toValue: 1,
          duration: 1100,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true
        }),
        Animated.timing(pillPulse, {
          toValue: 0,
          duration: 1100,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true
        })
      ])
    );

    floatAnimation.start();
    pulseAnimation.start();

    return () => {
      floatAnimation.stop();
      pulseAnimation.stop();
      sheetFloat.setValue(0);
      pillPulse.setValue(0);
    };
  }, [pillPulse, sheetFloat]);

  return (
    <View
      style={[
        styles.sceneFrame,
        compact ? styles.sceneFrameCompact : null,
        { backgroundColor: palette.backgroundSecondary, borderColor: palette.border }
      ]}
    >
      <View
        style={[
          styles.sheetBackdropCard,
          compact ? styles.sheetBackdropCardCompact : null,
          { backgroundColor: withAlpha(palette.primary, 0.08), borderColor: withAlpha(palette.primary, 0.2) }
        ]}
      />
      <Animated.View
        style={[
          styles.sheetCard,
          compact ? styles.sheetCardCompact : null,
          {
            backgroundColor: palette.card,
            borderColor: palette.border,
            transform: [
              {
                translateY: sheetFloat.interpolate({
                  inputRange: [0, 1],
                  outputRange: [8, -8]
                })
              }
            ]
          }
        ]}
      >
        <View style={[styles.sheetHandle, { backgroundColor: palette.border }]} />
        <View style={styles.quickLogHeader}>
          <Text style={[styles.quickLogTitle, { color: palette.text }]}>Quick log</Text>
          <Text style={[styles.quickLogMeta, { color: palette.primary }]}>Today</Text>
        </View>

        <View style={styles.quickLogToggleRow}>
          <Animated.View
            style={{
              transform: [
                {
                  scale: pillPulse.interpolate({
                    inputRange: [0, 1],
                    outputRange: [1, 1.05]
                  })
                }
              ]
            }}
          >
            <View style={[styles.quickLogToggleOn, { backgroundColor: palette.successSubtle, borderColor: palette.success }]}>
              <Text style={[styles.quickLogToggleLabel, { color: palette.success }]}>Workout</Text>
            </View>
          </Animated.View>
          <View style={[styles.quickLogToggleOff, { backgroundColor: palette.cardAlt, borderColor: palette.border }]}>
            <Text style={[styles.quickLogToggleLabel, { color: palette.textMuted }]}>Read</Text>
          </View>
          <View style={[styles.quickLogToggleOff, { backgroundColor: palette.cardAlt, borderColor: palette.border }]}>
            <Text style={[styles.quickLogToggleLabel, { color: palette.textMuted }]}>Prayer</Text>
          </View>
        </View>

        <View style={styles.quickMetricRow}>
          <MetricCard label="Study" value="45m" />
          <MetricCard label="Steps" value="8,240" />
        </View>
      </Animated.View>
    </View>
  );
}

function TrendsScene({ compact = false }: { compact?: boolean }) {
  const palette = useAppTheme();
  const shimmer = useRef(new Animated.Value(0)).current;
  const badgeFloat = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const shimmerAnimation = Animated.loop(
      Animated.timing(shimmer, {
        toValue: 1,
        duration: 2600,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: true
      })
    );

    const badgeAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(badgeFloat, {
          toValue: 1,
          duration: 1600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true
        }),
        Animated.timing(badgeFloat, {
          toValue: 0,
          duration: 1600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true
        })
      ])
    );

    shimmerAnimation.start();
    badgeAnimation.start();

    return () => {
      shimmerAnimation.stop();
      badgeAnimation.stop();
      shimmer.setValue(0);
      badgeFloat.setValue(0);
    };
  }, [badgeFloat, shimmer]);

  const bars = [0.22, 0.4, 0.56, 0.5, 0.72, 0.81, 0.93];
  const heatmap = [0.15, 0.2, 0.45, 0.7, 0.25, 0.8, 1];

  return (
    <View
      style={[
        styles.sceneFrame,
        compact ? styles.sceneFrameCompact : null,
        { backgroundColor: palette.backgroundSecondary, borderColor: palette.border }
      ]}
    >
      <View style={[styles.trendCard, compact ? styles.trendCardCompact : null, { backgroundColor: palette.card, borderColor: palette.border }]}>
        <View style={styles.trendHeader}>
          <Text style={[styles.previewTitle, { color: palette.text }]}>Momentum view</Text>
          <Text style={[styles.previewMeta, { color: palette.success }]}>+12%</Text>
        </View>

        <View style={[styles.trendBars, compact ? styles.trendBarsCompact : null]}>
          {bars.map((bar, index) => (
            <Animated.View
              key={`${bar}-${index}`}
              style={[
                styles.trendBarWrap,
                {
                  transform: [
                    {
                      translateY: shimmer.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0, index % 2 === 0 ? -5 : 4]
                      })
                    }
                  ]
                }
              ]}
            >
              <View style={[styles.trendBarTrack, { backgroundColor: palette.cardAlt, borderColor: palette.border }]}>
                <View
                  style={[
                    styles.trendBarFill,
                    {
                      height: `${bar * 100}%`,
                      backgroundColor: index >= 4 ? palette.success : palette.primary
                    }
                  ]}
                />
              </View>
            </Animated.View>
          ))}
        </View>

        <View style={styles.heatmapRow}>
          {heatmap.map((strength, index) => (
            <View
              key={`heat-${index}`}
              style={[
                styles.heatmapCell,
                compact ? styles.heatmapCellCompact : null,
                {
                  backgroundColor: withAlpha(palette.primary, 0.14 + strength * 0.3),
                  borderColor: withAlpha(palette.primary, 0.16 + strength * 0.2)
                }
              ]}
            />
          ))}
        </View>
      </View>

      <Animated.View
        style={[
          styles.floatingBadge,
          compact ? styles.floatingBadgeCompact : null,
          {
            backgroundColor: palette.warningSubtle,
            borderColor: palette.warning,
            transform: [
              {
                translateY: badgeFloat.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, -10]
                })
              }
            ]
          }
        ]}
      >
        <Text style={[styles.streakLabel, { color: palette.warning }]}>11 day streak</Text>
      </Animated.View>
    </View>
  );
}

function MetricCard({ label, value }: { label: string; value: string }) {
  const palette = useAppTheme();

  return (
    <View style={[styles.metricCard, { backgroundColor: palette.backgroundSecondary }]}>
      <Text style={[styles.metricLabel, { color: palette.textMuted }]}>{label}</Text>
      <Text style={[styles.metricValue, { color: palette.text }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  sceneFrame: {
    borderRadius: 24,
    borderWidth: 1,
    minHeight: 280,
    overflow: "hidden",
    padding: 18,
    justifyContent: "center"
  },
  sceneFrameCompact: {
    minHeight: 208,
    padding: 12
  },
  sceneGlow: {
    position: "absolute",
    width: 180,
    height: 180,
    borderRadius: 999,
    alignSelf: "center",
    top: 28
  },
  pulseCenterWrap: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 200
  },
  pulseCenterWrapCompact: {
    minHeight: 148
  },
  pulseOrbitLayer: {
    position: "absolute",
    width: 220,
    height: 220
  },
  pulseOrbitLayerCompact: {
    width: 176,
    height: 176
  },
  orbitChip: {
    position: "absolute",
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8
  },
  orbitChipTop: {
    top: 2,
    alignSelf: "center"
  },
  orbitChipLeft: {
    left: 0,
    top: 92
  },
  orbitChipRight: {
    right: 0,
    top: 124
  },
  orbitChipLabel: {
    ...typography.chip
  },
  pulseRingOuter: {
    width: 154,
    height: 154,
    borderRadius: 999,
    borderWidth: 12,
    alignItems: "center",
    justifyContent: "center"
  },
  pulseRingOuterCompact: {
    width: 124,
    height: 124
  },
  pulseRingArcPrimary: {
    position: "absolute",
    inset: -12,
    borderRadius: 999,
    borderWidth: 12,
    borderBottomColor: "transparent",
    borderLeftColor: "transparent"
  },
  pulseRingArcSecondary: {
    position: "absolute",
    inset: -12,
    borderRadius: 999,
    borderWidth: 12,
    borderTopColor: "transparent",
    borderRightColor: "transparent",
    transform: [{ rotate: "22deg" }]
  },
  pulseCenterCard: {
    width: 104,
    height: 104,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center"
  },
  pulseCenterCardCompact: {
    width: 84,
    height: 84
  },
  pulseValue: {
    ...typography.heroNumber,
    fontSize: 34,
    lineHeight: 38
  },
  pulseLabel: {
    ...typography.caption
  },
  sceneFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    marginTop: 6
  },
  scenePill: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8
  },
  scenePillLabel: {
    ...typography.chip
  },
  sceneFooterText: {
    ...typography.secondaryStrong
  },
  sheetBackdropCard: {
    position: "absolute",
    inset: 18,
    borderRadius: 22,
    borderWidth: 1,
    transform: [{ rotate: "-5deg" }, { translateX: -12 }, { translateY: 12 }]
  },
  sheetBackdropCardCompact: {
    inset: 12
  },
  sheetCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 16,
    gap: 16
  },
  sheetCardCompact: {
    padding: 12,
    gap: 12
  },
  sheetHandle: {
    alignSelf: "center",
    width: 52,
    height: 6,
    borderRadius: 999
  },
  quickLogHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12
  },
  quickLogTitle: {
    ...typography.cardTitle
  },
  quickLogMeta: {
    ...typography.secondaryStrong
  },
  quickLogToggleRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10
  },
  quickLogToggleOn: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10
  },
  quickLogToggleOff: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10
  },
  quickLogToggleLabel: {
    ...typography.secondaryStrong
  },
  quickMetricRow: {
    flexDirection: "row",
    gap: 10
  },
  metricCard: {
    flex: 1,
    borderRadius: 16,
    padding: 14,
    gap: 6
  },
  metricLabel: {
    ...typography.caption
  },
  metricValue: {
    ...typography.sectionTitle
  },
  trendCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 16,
    gap: 16
  },
  trendCardCompact: {
    padding: 12,
    gap: 12
  },
  trendHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  previewTitle: {
    ...typography.cardTitle
  },
  previewMeta: {
    ...typography.secondaryStrong
  },
  trendBars: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    height: 126
  },
  trendBarsCompact: {
    height: 92
  },
  trendBarWrap: {
    flex: 1,
    height: "100%"
  },
  trendBarTrack: {
    flex: 1,
    borderRadius: 999,
    borderWidth: 1,
    justifyContent: "flex-end",
    overflow: "hidden"
  },
  trendBarFill: {
    width: "100%",
    borderRadius: 999
  },
  heatmapRow: {
    flexDirection: "row",
    gap: 8,
    flexWrap: "wrap"
  },
  heatmapCell: {
    width: 28,
    height: 28,
    borderRadius: 9,
    borderWidth: 1
  },
  heatmapCellCompact: {
    width: 22,
    height: 22
  },
  floatingBadge: {
    position: "absolute",
    right: 16,
    top: 18,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8
  },
  floatingBadgeCompact: {
    top: 14,
    right: 14
  },
  streakLabel: {
    ...typography.chip
  }
});
