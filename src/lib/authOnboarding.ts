import AsyncStorage from "@react-native-async-storage/async-storage";

import { STORAGE_KEYS } from "./constants";

export async function hasSeenAuthOnboarding() {
  const value = await AsyncStorage.getItem(STORAGE_KEYS.authOnboardingSeen);
  return value === "1";
}

export async function markAuthOnboardingSeen() {
  await AsyncStorage.setItem(STORAGE_KEYS.authOnboardingSeen, "1");
}
