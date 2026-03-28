export type FieldType =
  | "number"
  | "duration"
  | "boolean"
  | "rating"
  | "text"
  | "counter"
  | "checklist"
  | "select"
  | "multi_select"
  | "time_of_day"
  | "photo"
  | "percentage";

export type GoalOperator = "gte" | "lte" | "eq" | "truthy" | "between";
export type Cadence = "daily" | "weekly";
export type ThemePreference = "light" | "dark" | "system";
export type SaveState = "idle" | "saving" | "saved" | "offline";
export type OfflineStatus = "pending" | "syncing" | "failed";
export type AppPeriod = "week" | "month" | "quarter" | "year";

export type FieldValue = number | boolean | string | string[] | null | undefined;

export interface ModuleField {
  id: string;
  label: string;
  type: FieldType;
  unit?: string;
  options?: string[];
  ratingMax?: number;
  placeholder?: string;
  required: boolean;
  sortOrder: number;
}

export interface ModuleGoal {
  id: string;
  fieldId: string;
  cadence: Cadence;
  operator: GoalOperator;
  target: number;
  targetMax?: number;
  label?: string;
}

export interface ReminderConfig {
  id: string;
  time: string;
  days: number[];
  message: string;
  enabled: boolean;
}

export interface ModuleDefinition {
  name: string;
  icon: string;
  color: string;
  weight: number;
  description?: string;
  fields: ModuleField[];
  goals: ModuleGoal[];
  reminders: ReminderConfig[];
}

export interface ModuleConfig extends ModuleDefinition {
  id: string;
  userId: string;
  isActive: boolean;
  isBuiltIn: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface EntryValue {
  fieldId: string;
  value: FieldValue;
}

export interface EntryRecord {
  id: string;
  userId: string;
  moduleId: string;
  date: string;
  values: EntryValue[];
  isComplete: boolean;
  completedAt?: string;
  updatedAt: string;
  lockedAt?: string;
  pendingSync?: boolean;
}

export interface GoalBreakdown {
  goalId: string;
  fieldId: string;
  goalMet: boolean;
  percentage: number;
  actual: number;
  target: number;
  label: string;
}

export interface ScoreRecord {
  id: string;
  userId: string;
  moduleId?: string;
  date: string;
  period: Cadence;
  score: number;
  goalsMetCount: number;
  goalsPartialCount: number;
  goalsTotalCount: number;
  breakdown?: GoalBreakdown[];
}

export interface StreakRecord {
  userId: string;
  moduleId: string;
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: string;
  streakThreshold: number;
}

export interface UserSettings {
  defaultView: Cadence;
  weekStartDay: 0 | 1;
  notificationsEnabled: boolean;
  theme: ThemePreference;
  strictMode: boolean;
  streakThreshold: number;
}

export interface AppUser {
  id: string;
  clerkId: string;
  name: string;
  email: string;
  timezone: string;
  createdAt: string;
  settings: UserSettings;
}

export interface OfflineQueueItem {
  id: string;
  type: "entry_upsert";
  payload: {
    moduleId: string;
    date: string;
    values: EntryValue[];
  };
  createdAt: string;
  retryCount: number;
  status: OfflineStatus;
}

export interface DashboardModuleData {
  module: ModuleConfig;
  entry?: EntryRecord;
  score: number;
  goalsMetCount: number;
  goalsTotalCount: number;
  streak: StreakRecord;
  requiredRemaining: number;
  quickLogFields: ModuleField[];
}

export interface DashboardSnapshot {
  lifeScore: number;
  trend: number;
  modules: DashboardModuleData[];
  incompleteModules: ModuleConfig[];
}

export interface TrendPoint {
  date: string;
  value: number;
}

export interface FieldTrendPoint {
  date: string;
  value: number;
  raw: FieldValue;
}

export interface PersistedAppState {
  user: AppUser | null;
  modules: ModuleConfig[];
  entries: EntryRecord[];
  offlineQueue: OfflineQueueItem[];
}

export interface ModuleDraft extends ModuleDefinition {
  id?: string;
}

export interface ImportFile {
  lifepulse_version: string;
  type: "module_config" | "module_bundle";
  exportedAt: string;
  module?: ModuleDefinition;
  modules?: ModuleDefinition[];
}

