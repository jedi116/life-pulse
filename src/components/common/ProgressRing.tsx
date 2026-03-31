import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Defs, LinearGradient, Stop } from "react-native-svg";

import { useAppTheme } from "../../hooks/useAppTheme";
import { typography } from "../../lib/typography";

interface ProgressRingProps {
  value: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  label?: string;
  secondaryLabel?: string;
}

export function ProgressRing({
  value,
  size = 88,
  strokeWidth = 10,
  color,
  label,
  secondaryLabel
}: ProgressRingProps) {
  const palette = useAppTheme();
  const clamped = Math.max(0, Math.min(100, value));
  const animatedValue = useRef(new Animated.Value(0)).current;
  const [displayValue, setDisplayValue] = useState(0);
  const gradientId = useId().replace(/:/g, "_");
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (displayValue / 100) * circumference;
  const strokeColors = useMemo(() => {
    if (clamped < 30) {
      return [palette.scoreRingLow, palette.scoreRingMid];
    }

    if (clamped < 60) {
      return [palette.scoreRingMid, palette.scoreRingHigh];
    }

    return [palette.scoreRingHigh, palette.scoreRingHigh];
  }, [clamped, palette.scoreRingHigh, palette.scoreRingLow, palette.scoreRingMid]);

  useEffect(() => {
    const listenerId = animatedValue.addListener(({ value: nextValue }) => {
      setDisplayValue(nextValue);
    });

    Animated.timing(animatedValue, {
      toValue: clamped,
      duration: 800,
      useNativeDriver: false
    }).start();

    return () => {
      animatedValue.removeListener(listenerId);
    };
  }, [animatedValue, clamped]);

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg width={size} height={size}>
        {!color ? (
          <Defs>
            <LinearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor={strokeColors[0]} />
              <Stop offset="100%" stopColor={strokeColors[1]} />
            </LinearGradient>
          </Defs>
        ) : null}
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={palette.scoreRingTrack}
          strokeWidth={strokeWidth}
          fill="transparent"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color ?? `url(#${gradientId})`}
          strokeWidth={strokeWidth}
          fill="transparent"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <View style={styles.labelWrap}>
        <Text
          style={[
            size >= 96 ? styles.heroLabel : size >= 72 ? styles.label : styles.miniLabel,
            { color: palette.text }
          ]}
        >
          {label ?? `${Math.round(displayValue)}%`}
        </Text>
        {secondaryLabel ? <Text style={[styles.secondary, { color: palette.textMuted }]}>{secondaryLabel}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center"
  },
  labelWrap: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center"
  },
  label: {
    ...typography.bodyStrong
  },
  heroLabel: {
    ...typography.heroNumber,
    fontSize: 30,
    lineHeight: 32,
    fontVariant: ["tabular-nums"]
  },
  miniLabel: {
    ...typography.chip
  },
  secondary: {
    ...typography.caption
  }
});
