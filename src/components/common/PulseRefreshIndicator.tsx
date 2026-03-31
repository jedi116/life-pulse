import React, { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";

import { useAppTheme } from "../../hooks/useAppTheme";
import { typography } from "../../lib/typography";

interface PulseRefreshIndicatorProps {
  visible: boolean;
  label?: string;
}

export function PulseRefreshIndicator({
  visible,
  label = "Refreshing your pulse"
}: PulseRefreshIndicatorProps) {
  const palette = useAppTheme();
  const spin = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) {
      spin.stopAnimation();
      spin.setValue(0);
      return;
    }

    const animation = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 900,
        easing: Easing.linear,
        useNativeDriver: true
      })
    );

    animation.start();

    return () => {
      animation.stop();
      spin.setValue(0);
    };
  }, [spin, visible]);

  if (!visible) {
    return null;
  }

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: palette.primarySubtle,
          borderColor: palette.borderAccent
        }
      ]}
    >
      <Animated.View
        style={[
          styles.spinnerWrap,
          {
            transform: [
              {
                rotate: spin.interpolate({
                  inputRange: [0, 1],
                  outputRange: ["0deg", "360deg"]
                })
              }
            ]
          }
        ]}
      >
        <View
          style={[
            styles.spinner,
            {
              borderColor: palette.primary,
              borderTopColor: "transparent"
            }
          ]}
        />
      </Animated.View>
      <Text style={[styles.label, { color: palette.primary }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10
  },
  spinnerWrap: {
    alignItems: "center",
    justifyContent: "center"
  },
  spinner: {
    width: 14,
    height: 14,
    borderRadius: 999,
    borderWidth: 2
  },
  label: {
    ...typography.secondaryStrong
  }
});
