import { useMemo, useRef } from "react";
import { Animated } from "react-native";

export function usePressScale(activeScale = 0.98) {
  const scale = useRef(new Animated.Value(1)).current;

  const animateTo = (toValue: number) => {
    Animated.spring(scale, {
      toValue,
      speed: 22,
      bounciness: 6,
      useNativeDriver: true
    }).start();
  };

  return useMemo(
    () => ({
      scaleStyle: {
        transform: [{ scale }]
      },
      onPressIn: () => animateTo(activeScale),
      onPressOut: () => animateTo(1)
    }),
    [activeScale, scale]
  );
}
