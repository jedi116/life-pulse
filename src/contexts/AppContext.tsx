import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useReducer } from "react";
import { Alert } from "react-native";

import { DEFAULT_USER_SETTINGS, STORAGE_KEYS } from "../lib/constants";
import { getTodayKey, isDateLocked } from "../lib/dateUtils";
import { createOfflineQueueItem, mergeEntryValues } from "../lib/offlineQueue";
import { computeCompletion, getDashboardSnapshot, getFieldTrend, getLifeScoreTrend, getModuleTrend, getRecentEntriesForModule } from "../lib/scoring";
import { prebuiltModules } from "../data/prebuiltModules";
import type {
  AppPeriod,
  AppUser,
  DashboardSnapshot,
  EntryRecord,
  EntryValue,
  ImportFile,
  ModuleConfig,
  ModuleDefinition,
  ModuleDraft,
  OfflineQueueItem,
  PersistedAppState,
  TrendPoint
} from "../types";

interface AppState {
  isReady: boolean;
  isAuthenticated: boolean;
  isOnline: boolean;
  user: AppUser | null;
  modules: ModuleConfig[];
  entries: EntryRecord[];
  offlineQueue: OfflineQueueItem[];
}

type Action =
  | { type: "HYDRATE"; payload: PersistedAppState }
  | { type: "SIGN_IN"; payload: AppUser }
  | { type: "SIGN_OUT" }
  | { type: "SET_CONNECTIVITY"; payload: boolean }
  | { type: "UPSERT_ENTRY"; payload: EntryRecord }
  | { type: "SET_QUEUE"; payload: OfflineQueueItem[] }
  | { type: "SET_MODULES"; payload: ModuleConfig[] }
  | { type: "SET_USER"; payload: AppUser };

const initialState: AppState = {
  isReady: false,
  isAuthenticated: false,
  isOnline: true,
  user: null,
  modules: [],
  entries: [],
  offlineQueue: []
};

function appReducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case "HYDRATE":
      return {
        ...state,
        isReady: true,
        isAuthenticated: Boolean(action.payload.user),
        user: action.payload.user,
        modules: action.payload.modules,
        entries: action.payload.entries,
        offlineQueue: action.payload.offlineQueue
      };
    case "SIGN_IN":
      return {
        ...state,
        isReady: true,
        isAuthenticated: true,
        user: action.payload
      };
    case "SIGN_OUT":
      return {
        ...state,
        isAuthenticated: false,
        user: null
      };
    case "SET_CONNECTIVITY":
      if (state.isOnline === action.payload) {
        return state;
      }

      return {
        ...state,
        isOnline: action.payload
      };
    case "UPSERT_ENTRY": {
      const nextEntries = state.entries.filter((entry) => entry.id !== action.payload.id);
      nextEntries.push(action.payload);
      return {
        ...state,
        entries: nextEntries.sort((left, right) => (left.date > right.date ? -1 : 1))
      };
    }
    case "SET_QUEUE":
      return {
        ...state,
        offlineQueue: action.payload
      };
    case "SET_MODULES":
      return {
        ...state,
        modules: action.payload.sort((left, right) => left.sortOrder - right.sortOrder)
      };
    case "SET_USER":
      return {
        ...state,
        user: action.payload,
        isAuthenticated: true
      };
    default:
      return state;
  }
}

function createUser(name: string, email: string): AppUser {
  const now = new Date().toISOString();
  return {
    id: `user_${Date.now()}`,
    clerkId: `local_${Date.now()}`,
    name,
    email,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    createdAt: now,
    settings: DEFAULT_USER_SETTINGS
  };
}

function createModuleFromDefinition(userId: string, definition: ModuleDefinition, sortOrder: number, builtIn = true): ModuleConfig {
  const timestamp = new Date().toISOString();
  const slug = definition.name.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");

  return {
    ...definition,
    id: `module_${slug}_${sortOrder}`,
    userId,
    isActive: true,
    isBuiltIn: builtIn,
    sortOrder,
    createdAt: timestamp,
    updatedAt: timestamp
  };
}

async function loadPersistedState() {
  const raw = await AsyncStorage.getItem(STORAGE_KEYS.appState);
  if (!raw) {
    return {
      user: null,
      modules: [],
      entries: [],
      offlineQueue: []
    } satisfies PersistedAppState;
  }

  return JSON.parse(raw) as PersistedAppState;
}

const AppContext = createContext<{
  isReady: boolean;
  isAuthenticated: boolean;
  isOnline: boolean;
  user: AppUser | null;
  modules: ModuleConfig[];
  entries: EntryRecord[];
  offlineQueue: OfflineQueueItem[];
  signIn: (email: string) => Promise<void>;
  signUp: (name: string, email: string) => Promise<void>;
  signOut: () => Promise<void>;
  setConnectivity: (value: boolean) => void;
  upsertEntry: (moduleId: string, date: string, values: EntryValue[]) => Promise<void>;
  quickLog: (moduleId: string, date: string, fieldId: string, value: EntryValue["value"]) => Promise<void>;
  updateProfile: (updates: Partial<Pick<AppUser, "name" | "timezone">>) => void;
  updateSettings: (updates: Partial<AppUser["settings"]>) => void;
  createModule: (draft: ModuleDraft) => void;
  updateModule: (moduleId: string, draft: ModuleDraft) => void;
  reorderModules: (orderedIds: string[]) => void;
  toggleModuleActive: (moduleId: string, isActive: boolean) => void;
  deleteModule: (moduleId: string, hardDelete?: boolean) => void;
  importModules: (payload: ImportFile, replaceExisting?: boolean) => void;
  drainOfflineQueue: () => void;
  getDashboardData: (cadence: "daily" | "weekly", date?: string) => DashboardSnapshot;
  getModuleTrendData: (moduleId: string, cadence: "daily" | "weekly", startDate: string, endDate: string) => TrendPoint[];
  getLifeTrendData: (cadence: "daily" | "weekly", startDate: string, endDate: string) => TrendPoint[];
  getFieldTrendData: (moduleId: string, fieldId: string, startDate: string, endDate: string) => ReturnType<typeof getFieldTrend>;
  getRecentEntries: (moduleId: string, days?: number) => EntryRecord[];
}>({
  isReady: false,
  isAuthenticated: false,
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
  updateProfile: () => undefined,
  updateSettings: () => undefined,
  createModule: () => undefined,
  updateModule: () => undefined,
  reorderModules: () => undefined,
  toggleModuleActive: () => undefined,
  deleteModule: () => undefined,
  importModules: () => undefined,
  drainOfflineQueue: () => undefined,
  getDashboardData: () => ({ lifeScore: 0, trend: 0, modules: [], incompleteModules: [] }),
  getModuleTrendData: () => [],
  getLifeTrendData: () => [],
  getFieldTrendData: () => [],
  getRecentEntries: () => []
});

export function AppProvider({ children }: React.PropsWithChildren) {
  const [state, dispatch] = useReducer(appReducer, initialState);

  useEffect(() => {
    loadPersistedState()
      .then((payload) => {
        dispatch({ type: "HYDRATE", payload });
      })
      .catch(() => {
        dispatch({
          type: "HYDRATE",
          payload: {
            user: null,
            modules: [],
            entries: [],
            offlineQueue: []
          }
        });
      });
  }, []);

  useEffect(() => {
    if (!state.isReady) {
      return;
    }

    const payload: PersistedAppState = {
      user: state.user,
      modules: state.modules,
      entries: state.entries,
      offlineQueue: state.offlineQueue
    };

    AsyncStorage.setItem(STORAGE_KEYS.appState, JSON.stringify(payload)).catch(() => undefined);
  }, [state.entries, state.isReady, state.modules, state.offlineQueue, state.user]);

  useEffect(() => {
    if (state.isOnline && state.offlineQueue.length > 0) {
      const nextQueue = state.offlineQueue.map((item) => ({
        ...item,
        status: "syncing" as const
      }));
      dispatch({ type: "SET_QUEUE", payload: [] });
      state.entries.forEach((entry) => {
        if (entry.pendingSync) {
          dispatch({
            type: "UPSERT_ENTRY",
            payload: {
              ...entry,
              pendingSync: false
            }
          });
        }
      });

      if (nextQueue.length > 0) {
        Alert.alert("Offline sync complete", `${nextQueue.length} queued changes synced.`);
      }
    }
  }, [state.entries, state.isOnline, state.offlineQueue]);

  const signUp = useCallback(async (name: string, email: string) => {
    const user = createUser(name, email);
    const modules = prebuiltModules.map((module, index) => createModuleFromDefinition(user.id, module, index + 1));
    dispatch({ type: "SET_MODULES", payload: modules });
    dispatch({ type: "SET_USER", payload: user });
  }, []);

  const signIn = useCallback(async (email: string) => {
    if (state.user && state.user.email.toLowerCase() === email.toLowerCase()) {
      dispatch({ type: "SIGN_IN", payload: state.user });
      return;
    }

    if (!state.user) {
      await signUp("LifePulse User", email);
      return;
    }

    throw new Error("No local account matches that email yet. Create one with Sign Up.");
  }, [signUp, state.user]);

  const signOut = useCallback(async () => {
    dispatch({ type: "SIGN_OUT" });
  }, []);

  const updateProfile = useCallback((updates: Partial<Pick<AppUser, "name" | "timezone">>) => {
    if (!state.user) {
      return;
    }

    dispatch({
      type: "SET_USER",
      payload: {
        ...state.user,
        ...updates
      }
    });
  }, [state.user]);

  const updateSettings = useCallback((updates: Partial<AppUser["settings"]>) => {
    if (!state.user) {
      return;
    }

    dispatch({
      type: "SET_USER",
      payload: {
        ...state.user,
        settings: {
          ...state.user.settings,
          ...updates
        }
      }
    });
  }, [state.user]);

  const upsertEntry = useCallback(async (moduleId: string, date: string, values: EntryValue[]) => {
    if (!state.user) {
      return;
    }

    if (isDateLocked(date, state.user.settings.strictMode)) {
      throw new Error("This entry is locked. Strict Mode prevents editing past entries.");
    }

    const module = state.modules.find((item) => item.id === moduleId);
    if (!module) {
      return;
    }

    const existing = state.entries.find((item) => item.moduleId === moduleId && item.date === date);
    const mergedValues = mergeEntryValues(existing?.values ?? [], values);
    const isComplete = computeCompletion(module, mergedValues);
    const now = new Date().toISOString();
    const entry: EntryRecord = {
      id: existing?.id ?? `entry_${moduleId}_${date}`,
      userId: state.user.id,
      moduleId,
      date,
      values: mergedValues,
      isComplete,
      completedAt: isComplete ? existing?.completedAt ?? now : undefined,
      updatedAt: now,
      lockedAt: existing?.lockedAt,
      pendingSync: !state.isOnline
    };

    dispatch({ type: "UPSERT_ENTRY", payload: entry });

    if (!state.isOnline) {
      dispatch({
        type: "SET_QUEUE",
        payload: [...state.offlineQueue, createOfflineQueueItem(moduleId, date, values)]
      });
    }
  }, [state.entries, state.isOnline, state.modules, state.offlineQueue, state.user]);

  const quickLog = useCallback(async (moduleId: string, date: string, fieldId: string, value: EntryValue["value"]) => {
    await upsertEntry(moduleId, date, [{ fieldId, value }]);
  }, [upsertEntry]);

  const createModule = useCallback((draft: ModuleDraft) => {
    if (!state.user) {
      return;
    }

    const module = createModuleFromDefinition(state.user.id, draft, state.modules.length + 1, false);
    dispatch({
      type: "SET_MODULES",
      payload: [...state.modules, module]
    });
  }, [state.modules, state.user]);

  const updateModule = useCallback((moduleId: string, draft: ModuleDraft) => {
    const nextModules = state.modules.map((module) =>
      module.id === moduleId
        ? {
            ...module,
            ...draft,
            updatedAt: new Date().toISOString()
          }
        : module
    );

    dispatch({ type: "SET_MODULES", payload: nextModules });
  }, [state.modules]);

  const reorderModules = useCallback((orderedIds: string[]) => {
    const orderMap = new Map(orderedIds.map((id, index) => [id, index + 1]));
    const nextModules = state.modules.map((module) => ({
      ...module,
      sortOrder: orderMap.get(module.id) ?? module.sortOrder
    }));
    dispatch({ type: "SET_MODULES", payload: nextModules });
  }, [state.modules]);

  const toggleModuleActive = useCallback((moduleId: string, isActive: boolean) => {
    dispatch({
      type: "SET_MODULES",
      payload: state.modules.map((module) => (module.id === moduleId ? { ...module, isActive } : module))
    });
  }, [state.modules]);

  const deleteModule = useCallback((moduleId: string, hardDelete = false) => {
    if (hardDelete) {
      dispatch({ type: "SET_MODULES", payload: state.modules.filter((module) => module.id !== moduleId) });
      return;
    }

    toggleModuleActive(moduleId, false);
  }, [state.modules, toggleModuleActive]);

  const importModules = useCallback((payload: ImportFile, replaceExisting = false) => {
    if (!state.user) {
      return;
    }

    const userId = state.user.id;
    const imported = payload.type === "module_bundle" ? payload.modules ?? [] : payload.module ? [payload.module] : [];
    let nextModules = [...state.modules];

    imported.forEach((moduleDefinition, index) => {
      const existingIndex = nextModules.findIndex((item) => item.name === moduleDefinition.name);
      if (existingIndex >= 0 && replaceExisting) {
        nextModules.splice(existingIndex, 1);
      }

      const safeDefinition =
        existingIndex >= 0 && !replaceExisting
          ? {
              ...moduleDefinition,
              name: `${moduleDefinition.name} (imported)`
            }
          : moduleDefinition;

      nextModules.push(createModuleFromDefinition(userId, safeDefinition, nextModules.length + index + 1, false));
    });

    dispatch({ type: "SET_MODULES", payload: nextModules });
  }, [state.modules, state.user]);

  const setConnectivity = useCallback((value: boolean) => {
    dispatch({ type: "SET_CONNECTIVITY", payload: value });
  }, []);

  const drainOfflineQueue = useCallback(() => {
    dispatch({ type: "SET_QUEUE", payload: [] });
  }, []);

  const getDashboardData = useCallback((cadence: "daily" | "weekly", date = getTodayKey()) => {
    if (!state.user) {
      return {
        lifeScore: 0,
        trend: 0,
        modules: [],
        incompleteModules: []
      };
    }

    return getDashboardSnapshot(state.user, state.modules, state.entries, cadence, date);
  }, [state.entries, state.modules, state.user]);

  const getModuleTrendData = useCallback((moduleId: string, cadence: "daily" | "weekly", startDate: string, endDate: string) => {
    const module = state.modules.find((item) => item.id === moduleId);
    if (!module || !state.user) {
      return [];
    }

    return getModuleTrend(module, state.entries, state.user.settings.weekStartDay, cadence, startDate, endDate);
  }, [state.entries, state.modules, state.user]);

  const getLifeTrendData = useCallback((cadence: "daily" | "weekly", startDate: string, endDate: string) => {
    if (!state.user) {
      return [];
    }

    return getLifeScoreTrend(state.user, state.modules, state.entries, cadence, startDate, endDate);
  }, [state.entries, state.modules, state.user]);

  const getFieldTrendData = useCallback((moduleId: string, fieldId: string, startDate: string, endDate: string) => {
    const module = state.modules.find((item) => item.id === moduleId);
    if (!module) {
      return [];
    }

    return getFieldTrend(module, fieldId, state.entries, startDate, endDate);
  }, [state.entries, state.modules]);

  const getRecentEntries = useCallback((moduleId: string, days = 7) => getRecentEntriesForModule(moduleId, state.entries, days), [state.entries]);

  const value = useMemo(() => ({
    isReady: state.isReady,
    isAuthenticated: state.isAuthenticated,
    isOnline: state.isOnline,
    user: state.user,
    modules: state.modules,
    entries: state.entries,
    offlineQueue: state.offlineQueue,
    signIn,
    signUp,
    signOut,
    setConnectivity,
    upsertEntry,
    quickLog,
    updateProfile,
    updateSettings,
    createModule,
    updateModule,
    reorderModules,
    toggleModuleActive,
    deleteModule,
    importModules,
    drainOfflineQueue,
    getDashboardData,
    getModuleTrendData,
    getLifeTrendData,
    getFieldTrendData,
    getRecentEntries
  }), [
    createModule,
    deleteModule,
    drainOfflineQueue,
    getDashboardData,
    getFieldTrendData,
    getLifeTrendData,
    getModuleTrendData,
    getRecentEntries,
    importModules,
    quickLog,
    reorderModules,
    setConnectivity,
    signIn,
    signOut,
    signUp,
    state.entries,
    state.isAuthenticated,
    state.isOnline,
    state.isReady,
    state.modules,
    state.offlineQueue,
    state.user,
    toggleModuleActive,
    updateModule,
    updateProfile,
    updateSettings,
    upsertEntry
  ]);

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  return useContext(AppContext);
}
