import { DEFAULT_USER_SETTINGS } from "./constants";
import type { PersistedAppState, ThemePreference, UserSettings } from "../types";

type LegacySettings = Partial<UserSettings> & {
  theme?: ThemePreference;
};

export function normalizeUserSettings(settings?: LegacySettings | null): UserSettings {
  const { theme, themeMode, themeStyle, ...rest } = settings ?? {};

  return {
    ...DEFAULT_USER_SETTINGS,
    ...rest,
    themeMode: themeMode ?? theme ?? DEFAULT_USER_SETTINGS.themeMode,
    themeStyle: themeStyle ?? DEFAULT_USER_SETTINGS.themeStyle
  };
}

export function normalizePersistedState(payload: PersistedAppState): PersistedAppState {
  if (!payload.user) {
    return payload;
  }

  return {
    ...payload,
    user: {
      ...payload.user,
      settings: normalizeUserSettings(payload.user.settings)
    }
  };
}
