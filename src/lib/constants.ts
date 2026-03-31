import type { FieldType, UserSettings } from "../types";

export const APP_NAME = "LifePulse";

export const STORAGE_KEYS = {
  appState: "lifepulse_app_state",
  offlineQueue: "lifepulse_offline_queue",
  dashboardCache: "lifepulse_cache_dashboard",
  streakCelebrations: "lifepulse_streak_celebrations",
  authOnboardingSeen: "lifepulse_auth_onboarding_seen"
} as const;

export const SCORE_COLORS = {
  primary: "#6366F1",
  success: "#22C55E",
  warning: "#F59E0B",
  danger: "#EF4444",
  muted: "#94A3B8"
} as const;

export const MODULE_COLOR_PALETTE = [
  "#5B8A6A",
  "#5878A5",
  "#9B6EB5",
  "#D49568",
  "#C75450",
  "#7AADCF",
  "#C4A0D4",
  "#E8A87C"
];

export const DEFAULT_USER_SETTINGS: UserSettings = {
  defaultView: "daily",
  weekStartDay: 1,
  notificationsEnabled: true,
  themeMode: "system",
  themeStyle: "warm",
  nudgeStartHour: 18,
  strictMode: true,
  streakThreshold: 80
};

export const FIELD_TYPE_LABELS: Record<FieldType, string> = {
  number: "Number",
  duration: "Duration",
  boolean: "Boolean",
  rating: "Rating",
  text: "Text",
  counter: "Counter",
  checklist: "Checklist",
  select: "Select",
  multi_select: "Multi Select",
  time_of_day: "Time of Day",
  photo: "Photo",
  percentage: "Percentage"
};

export const SUPPORTED_GOAL_OPERATORS: Record<FieldType, string[]> = {
  number: ["gte", "lte", "eq", "between"],
  duration: ["gte", "lte", "between"],
  boolean: ["truthy"],
  rating: ["gte", "lte", "eq"],
  text: ["truthy"],
  counter: ["gte", "lte", "eq", "between"],
  checklist: ["gte", "lte", "eq", "between"],
  select: ["eq"],
  multi_select: ["gte", "lte"],
  time_of_day: ["lte", "gte"],
  photo: ["truthy"],
  percentage: ["gte", "lte", "eq", "between"]
};

export const BUILDER_STEPS = [
  "Basics",
  "Fields",
  "Goals",
  "Reminders",
  "Review"
] as const;

export const PERIOD_OPTIONS = [
  { label: "Week", value: "week" },
  { label: "Month", value: "month" },
  { label: "3 Months", value: "quarter" },
  { label: "Year", value: "year" }
] as const;
