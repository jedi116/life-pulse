import { Platform } from "react-native";
import Constants from "expo-constants";

type ExpoHaptics = typeof import("expo-haptics");

let expoHapticsPromise: Promise<ExpoHaptics | null> | null = null;

function shouldSkipHaptics() {
  return Platform.OS === "web" || Constants.expoConfig?.extra?.e2e === true || process.env.EXPO_PUBLIC_E2E === "1";
}

async function getHapticsModule() {
  if (shouldSkipHaptics()) {
    return null;
  }

  if (!expoHapticsPromise) {
    expoHapticsPromise = import("expo-haptics")
      .then((module) => module)
      .catch(() => null);
  }

  return expoHapticsPromise;
}

export async function triggerSelectionHaptic() {
  const haptics = await getHapticsModule();
  await haptics?.selectionAsync();
}

export async function triggerImpactHaptic(style: "light" | "medium" = "light") {
  const haptics = await getHapticsModule();
  if (!haptics) {
    return;
  }

  await haptics.impactAsync(
    style === "medium" ? haptics.ImpactFeedbackStyle.Medium : haptics.ImpactFeedbackStyle.Light
  );
}

export async function triggerNotificationHaptic(type: "success" | "warning" | "error") {
  const haptics = await getHapticsModule();
  if (!haptics) {
    return;
  }

  const feedbackType =
    type === "success"
      ? haptics.NotificationFeedbackType.Success
      : type === "warning"
        ? haptics.NotificationFeedbackType.Warning
        : haptics.NotificationFeedbackType.Error;

  await haptics.notificationAsync(feedbackType);
}
