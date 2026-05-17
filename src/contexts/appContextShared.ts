import React, { createContext } from "react";

import type {
  CoachGoalDraft,
  CoachMemorySnapshot,
  CoachPlanDraft,
  CoachProposal,
  CoachSnapshot,
  CoachThreadMessage,
  CoachThreadRecord,
  OnboardingPlanSeed,
  WeeklyRetroOutput
} from "../coaching/contracts";
import { emptyCoachSnapshot, emptyWeeklyRetro } from "../coaching/contracts";
import type {
  AppUser,
  DashboardSnapshot,
  EntryRecord,
  EntryValue,
  GoalMilestoneRecord,
  GoalRecord,
  ImportFile,
  ModuleConfig,
  ModuleDraft,
  OfflineQueueItem,
  TrendPoint
} from "../types";

export interface AppContextValue {
  isReady: boolean;
  isAuthenticated: boolean;
  blockingError: string | null;
  isOnline: boolean;
  user: AppUser | null;
  modules: ModuleConfig[];
  entries: EntryRecord[];
  goals: GoalRecord[];
  offlineQueue: OfflineQueueItem[];
  coachThread: CoachThreadRecord | null;
  coachMessages: CoachThreadMessage[];
  coachProposals: CoachProposal[];
  coachPlanDrafts: CoachPlanDraft[];
  coachMemory: CoachMemorySnapshot | null;
  signIn: (email: string, password?: string) => Promise<void>;
  signUp: (name: string, email: string, password?: string) => Promise<void>;
  signOut: () => Promise<void>;
  setConnectivity: (value: boolean) => void;
  upsertEntry: (moduleId: string, date: string, values: EntryValue[]) => Promise<void>;
  quickLog: (moduleId: string, date: string, fieldId: string, value: EntryValue["value"]) => Promise<void>;
  updateProfile: (updates: Partial<Pick<AppUser, "name" | "timezone">>) => Promise<void>;
  updateSettings: (updates: Partial<AppUser["settings"]>) => Promise<void>;
  createModule: (draft: ModuleDraft) => Promise<void>;
  updateModule: (moduleId: string, draft: ModuleDraft) => Promise<void>;
  reorderModules: (orderedIds: string[]) => Promise<void>;
  toggleModuleActive: (moduleId: string, isActive: boolean) => Promise<void>;
  deleteModule: (moduleId: string, hardDelete?: boolean) => Promise<void>;
  importModules: (payload: ImportFile, replaceExisting?: boolean) => Promise<void>;
  createGoal: (draft: CoachGoalDraft) => Promise<void>;
  updateGoal: (goalId: string, updates: Partial<GoalRecord>) => Promise<void>;
  reorderGoals: (orderedIds: string[]) => Promise<void>;
  getGoalMilestones: (goalId: string) => GoalMilestoneRecord[];
  drainOfflineQueue: () => void;
  getDashboardData: (cadence: "daily" | "weekly", date?: string) => DashboardSnapshot;
  getCoachSnapshot: (date?: string) => CoachSnapshot;
  getWeeklyRetro: (date?: string) => WeeklyRetroOutput;
  refreshCoachSnapshot: (date?: string, force?: boolean) => Promise<void>;
  refreshDailyPulse: (date?: string, force?: boolean) => Promise<void>;
  refreshWeeklyRetro: (date?: string, force?: boolean) => Promise<void>;
  ensureCoachWorkspace: () => Promise<void>;
  sendCoachMessage: (message: string, date?: string) => Promise<void>;
  applyCoachProposal: (proposalId: string) => Promise<void>;
  rejectCoachProposal: (proposalId: string) => Promise<void>;
  startOnboardingPlan: (seed: OnboardingPlanSeed, origin?: "onboarding" | "replan") => Promise<CoachPlanDraft>;
  acceptPlanDraft: (planDraftId: string) => Promise<void>;
  getModuleTrendData: (moduleId: string, cadence: "daily" | "weekly", startDate: string, endDate: string) => TrendPoint[];
  getLifeTrendData: (cadence: "daily" | "weekly", startDate: string, endDate: string) => TrendPoint[];
  getFieldTrendData: (
    moduleId: string,
    fieldId: string,
    startDate: string,
    endDate: string
  ) => Array<{ date: string; value: number; raw: EntryValue["value"] }>;
  getRecentEntries: (moduleId: string, days?: number) => EntryRecord[];
}

export const emptyDashboardSnapshot: DashboardSnapshot = {
  lifeScore: 0,
  trend: 0,
  modules: [],
  incompleteModules: []
};

export const AppContext = createContext<AppContextValue>({
  isReady: false,
  isAuthenticated: false,
  blockingError: null,
  isOnline: true,
  user: null,
  modules: [],
  entries: [],
  goals: [],
  offlineQueue: [],
  coachThread: null,
  coachMessages: [],
  coachProposals: [],
  coachPlanDrafts: [],
  coachMemory: null,
  signIn: async () => undefined,
  signUp: async () => undefined,
  signOut: async () => undefined,
  setConnectivity: () => undefined,
  upsertEntry: async () => undefined,
  quickLog: async () => undefined,
  updateProfile: async () => undefined,
  updateSettings: async () => undefined,
  createModule: async () => undefined,
  updateModule: async () => undefined,
  reorderModules: async () => undefined,
  toggleModuleActive: async () => undefined,
  deleteModule: async () => undefined,
  importModules: async () => undefined,
  createGoal: async () => undefined,
  updateGoal: async () => undefined,
  reorderGoals: async () => undefined,
  getGoalMilestones: () => [],
  drainOfflineQueue: () => undefined,
  getDashboardData: () => emptyDashboardSnapshot,
  getCoachSnapshot: () => emptyCoachSnapshot,
  getWeeklyRetro: () => emptyWeeklyRetro,
  refreshCoachSnapshot: async () => undefined,
  refreshDailyPulse: async () => undefined,
  refreshWeeklyRetro: async () => undefined,
  ensureCoachWorkspace: async () => undefined,
  sendCoachMessage: async () => undefined,
  applyCoachProposal: async () => undefined,
  rejectCoachProposal: async () => undefined,
  startOnboardingPlan: async () => ({
    id: "plan_unavailable",
    origin: "onboarding",
    status: "draft",
    title: "Plan unavailable",
    summary: "The coach planning layer is not ready yet.",
    modules: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }),
  acceptPlanDraft: async () => undefined,
  getModuleTrendData: () => [],
  getLifeTrendData: () => [],
  getFieldTrendData: () => [],
  getRecentEntries: () => []
});
