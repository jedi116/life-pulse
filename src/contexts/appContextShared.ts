import React, { createContext } from "react";

import type {
  AppUser,
  DashboardSnapshot,
  EntryRecord,
  EntryValue,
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
  offlineQueue: OfflineQueueItem[];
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
  drainOfflineQueue: () => void;
  getDashboardData: (cadence: "daily" | "weekly", date?: string) => DashboardSnapshot;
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
  offlineQueue: [],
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
  drainOfflineQueue: () => undefined,
  getDashboardData: () => emptyDashboardSnapshot,
  getModuleTrendData: () => [],
  getLifeTrendData: () => [],
  getFieldTrendData: () => [],
  getRecentEntries: () => []
});
