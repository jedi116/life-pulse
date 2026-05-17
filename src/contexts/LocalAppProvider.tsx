import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { useCallback, useEffect, useMemo, useReducer } from "react";
import { Alert } from "react-native";

import { AppContext } from "./appContextShared";
import type {
  CoachMemorySnapshot,
  CoachPlanDraft,
  CoachThreadRecord,
  OnboardingPlanSeed
} from "../coaching/contracts";
import { buildCoachSnapshot } from "../coaching/dailyPulse";
import { buildPlanDraft } from "../coaching/goalPlanning";
import { buildWeeklyRetro } from "../coaching/weeklyRetro";
import { DEFAULT_USER_SETTINGS, STORAGE_KEYS } from "../lib/constants";
import { createModuleFromDefinition, createUser } from "../lib/appFactories";
import { getTodayKey, isDateLocked } from "../lib/dateUtils";
import { createE2EAuthenticatedState } from "../lib/e2eScenario";
import { registerE2ERuntime } from "../lib/e2eRuntime";
import { createOfflineQueueItem, mergeEntryValues } from "../lib/offlineQueue";
import { normalizePersistedState } from "../lib/userSettings";
import {
  computeCompletion,
  getDashboardSnapshot,
  getFieldTrend,
  getLifeScoreTrend,
  getModuleTrend,
  getRecentEntriesForModule
} from "../lib/scoring";
import { prebuiltModules } from "../data/prebuiltModules";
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
  PersistedAppState,
  TrendPoint
} from "../types";

interface LocalState {
  isReady: boolean;
  isAuthenticated: boolean;
  isOnline: boolean;
  user: AppUser | null;
  modules: ModuleConfig[];
  entries: EntryRecord[];
  goals: GoalRecord[];
  goalMilestones: GoalMilestoneRecord[];
  coachPlanDrafts: CoachPlanDraft[];
  coachMemory: CoachMemorySnapshot | null;
  offlineQueue: OfflineQueueItem[];
}

interface LocalPersistedState extends PersistedAppState {
  goals?: GoalRecord[];
  goalMilestones?: GoalMilestoneRecord[];
  coachPlanDrafts?: CoachPlanDraft[];
  coachMemory?: CoachMemorySnapshot | null;
}

type Action =
  | { type: "HYDRATE"; payload: LocalPersistedState }
  | { type: "SIGN_IN"; payload: AppUser }
  | { type: "SIGN_OUT" }
  | { type: "SET_CONNECTIVITY"; payload: boolean }
  | { type: "UPSERT_ENTRY"; payload: EntryRecord }
  | { type: "SET_QUEUE"; payload: OfflineQueueItem[] }
  | { type: "SET_MODULES"; payload: ModuleConfig[] }
  | { type: "SET_USER"; payload: AppUser }
  | { type: "SET_GOALS"; payload: GoalRecord[] }
  | { type: "SET_GOAL_MILESTONES"; payload: GoalMilestoneRecord[] }
  | { type: "SET_PLAN_DRAFTS"; payload: CoachPlanDraft[] }
  | { type: "SET_COACH_MEMORY"; payload: CoachMemorySnapshot | null };

const initialState: LocalState = {
  isReady: false,
  isAuthenticated: false,
  isOnline: true,
  user: null,
  modules: [],
  entries: [],
  goals: [],
  goalMilestones: [],
  coachPlanDrafts: [],
  coachMemory: null,
  offlineQueue: []
};

const emptyPersistedState: LocalPersistedState = {
  user: null,
  modules: [],
  entries: [],
  goals: [],
  goalMilestones: [],
  coachPlanDrafts: [],
  coachMemory: null,
  offlineQueue: []
};

function localReducer(state: LocalState, action: Action): LocalState {
  switch (action.type) {
    case "HYDRATE":
      return {
        ...state,
        isReady: true,
        isAuthenticated: Boolean(action.payload.user),
        user: action.payload.user,
        modules: action.payload.modules,
        entries: action.payload.entries,
        goals: action.payload.goals ?? [],
        goalMilestones: action.payload.goalMilestones ?? [],
        coachPlanDrafts: action.payload.coachPlanDrafts ?? [],
        coachMemory: action.payload.coachMemory ?? null,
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
        user: null,
        coachPlanDrafts: [],
        coachMemory: null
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
    case "SET_GOALS":
      return {
        ...state,
        goals: action.payload.sort((left, right) => left.priority - right.priority)
      };
    case "SET_GOAL_MILESTONES":
      return {
        ...state,
        goalMilestones: action.payload
      };
    case "SET_PLAN_DRAFTS":
      return {
        ...state,
        coachPlanDrafts: action.payload.sort((left, right) => (left.updatedAt < right.updatedAt ? 1 : -1))
      };
    case "SET_COACH_MEMORY":
      return {
        ...state,
        coachMemory: action.payload
      };
    default:
      return state;
  }
}

async function loadPersistedState() {
  const raw = await AsyncStorage.getItem(STORAGE_KEYS.appState);
  if (!raw) {
    return emptyPersistedState;
  }

  const payload = JSON.parse(raw) as LocalPersistedState;
  const normalized = normalizePersistedState(payload);

  return {
    ...payload,
    ...normalized,
    goals: payload.goals ?? [],
    goalMilestones: payload.goalMilestones ?? [],
    coachPlanDrafts: payload.coachPlanDrafts ?? [],
    coachMemory: payload.coachMemory ?? null
  };
}

function buildLocalGoalMilestones(goal: GoalRecord): GoalMilestoneRecord[] {
  const nowId = Date.now();

  if (
    goal.type === "target" &&
    goal.startingValue !== undefined &&
    goal.targetValue !== undefined &&
    goal.startingValue !== goal.targetValue
  ) {
    const delta = goal.targetValue - goal.startingValue;

    return [
      { id: `milestone_${nowId}_1`, goalId: goal.id, userId: goal.userId, title: "25% there", targetValue: goal.startingValue + delta * 0.25, achieved: false, sortOrder: 1 },
      { id: `milestone_${nowId}_2`, goalId: goal.id, userId: goal.userId, title: "Halfway there", targetValue: goal.startingValue + delta * 0.5, achieved: false, sortOrder: 2 },
      { id: `milestone_${nowId}_3`, goalId: goal.id, userId: goal.userId, title: "Home stretch", targetValue: goal.startingValue + delta * 0.75, achieved: false, sortOrder: 3 },
      { id: `milestone_${nowId}_4`, goalId: goal.id, userId: goal.userId, title: `Goal reached: ${goal.title}`, targetValue: goal.targetValue, achieved: false, sortOrder: 4 }
    ];
  }

  if (goal.type === "consistency") {
    return [
      { id: `milestone_${nowId}_1`, goalId: goal.id, userId: goal.userId, title: "First full week on target", targetValue: 1, achieved: false, sortOrder: 1 },
      { id: `milestone_${nowId}_2`, goalId: goal.id, userId: goal.userId, title: "4 weeks in a row", targetValue: 4, achieved: false, sortOrder: 2 },
      { id: `milestone_${nowId}_3`, goalId: goal.id, userId: goal.userId, title: "12 consistent weeks", targetValue: 12, achieved: false, sortOrder: 3 },
      { id: `milestone_${nowId}_4`, goalId: goal.id, userId: goal.userId, title: "26-week identity shift", targetValue: 26, achieved: false, sortOrder: 4 }
    ];
  }

  return [
    { id: `milestone_${nowId}_1`, goalId: goal.id, userId: goal.userId, title: "30-day check-in", targetValue: 30, achieved: false, sortOrder: 1 },
    { id: `milestone_${nowId}_2`, goalId: goal.id, userId: goal.userId, title: "90-day check-in", targetValue: 90, achieved: false, sortOrder: 2 },
    { id: `milestone_${nowId}_3`, goalId: goal.id, userId: goal.userId, title: "180-day check-in", targetValue: 180, achieved: false, sortOrder: 3 }
  ];
}

function createLocalGoal(userId: string, draft: Omit<GoalRecord, "id" | "userId" | "createdAt" | "updatedAt" | "progressPercent"> & { progressPercent?: number; progressLabel?: string }): GoalRecord {
  const timestamp = new Date().toISOString();
  const id = `goal_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  return {
    ...draft,
    id,
    userId,
    progressPercent: draft.progressPercent ?? 0,
    progressLabel: draft.progressLabel ?? "Waiting for signal",
    createdAt: timestamp,
    updatedAt: timestamp
  };
}

function deriveDefaultGoals(userId: string, modules: ModuleConfig[]): GoalRecord[] {
  return modules
    .slice()
    .sort((left, right) => left.sortOrder - right.sortOrder)
    .slice(0, 3)
    .map((module, index) =>
      createLocalGoal(userId, {
        title: module.name,
        lifeArea:
          module.name.toLowerCase().includes("spiritual") ? "faith_spiritual"
            : module.name.toLowerCase().includes("knowledge") ? "learn_grow"
              : "body_fitness",
        icon: module.icon,
        type: "journey",
        priority: index + 1,
        status: "active",
        moduleId: module.id,
        context: `Derived from your ${module.name} module.`
      })
    );
}

export function LocalAppProvider({ children }: React.PropsWithChildren) {
  const [state, dispatch] = useReducer(localReducer, initialState);

  useEffect(() => {
    loadPersistedState()
      .then((payload) => {
        dispatch({ type: "HYDRATE", payload });
      })
      .catch(() => {
        dispatch({
          type: "HYDRATE",
          payload: emptyPersistedState
        });
      });
  }, []);

  useEffect(() => {
    if (!state.isReady) {
      return;
    }

    const payload: LocalPersistedState = {
      user: state.user,
      modules: state.modules,
      entries: state.entries,
      goals: state.goals,
      goalMilestones: state.goalMilestones,
      coachPlanDrafts: state.coachPlanDrafts,
      coachMemory: state.coachMemory,
      offlineQueue: state.offlineQueue
    };

    AsyncStorage.setItem(STORAGE_KEYS.appState, JSON.stringify(payload)).catch(() => undefined);
  }, [state.coachMemory, state.coachPlanDrafts, state.entries, state.goalMilestones, state.goals, state.isReady, state.modules, state.offlineQueue, state.user]);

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

  const signUp = useCallback(async (name: string, email: string, _password?: string) => {
    const user = createUser(name, email);
    const modules = prebuiltModules.map((module, index) => createModuleFromDefinition(user.id, module, index + 1));
    const goals = deriveDefaultGoals(user.id, modules);
    dispatch({ type: "SET_MODULES", payload: modules });
    dispatch({ type: "SET_GOALS", payload: goals });
    dispatch({ type: "SET_GOAL_MILESTONES", payload: goals.flatMap(buildLocalGoalMilestones) });
    dispatch({
      type: "SET_COACH_MEMORY",
      payload: {
        activePriorities: goals.map((goal) => goal.title),
        acceptedProposalTitles: [],
        recentInterventionTitles: [],
        latestPlanSummary: "Default local setup created.",
        updatedAt: new Date().toISOString()
      }
    });
    dispatch({ type: "SET_USER", payload: user });
  }, []);

  const signIn = useCallback(async (email: string, _password?: string) => {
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

  const updateProfile = useCallback(async (updates: Partial<Pick<AppUser, "name" | "timezone">>) => {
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

  const updateSettings = useCallback(async (updates: Partial<AppUser["settings"]>) => {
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

  const createModule = useCallback(async (draft: ModuleDraft) => {
    if (!state.user) {
      return;
    }

    const module = createModuleFromDefinition(state.user.id, draft, state.modules.length + 1, false);
    dispatch({
      type: "SET_MODULES",
      payload: [...state.modules, module]
    });
  }, [state.modules, state.user]);

  const updateModule = useCallback(async (moduleId: string, draft: ModuleDraft) => {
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

  const reorderModules = useCallback(async (orderedIds: string[]) => {
    const orderMap = new Map(orderedIds.map((id, index) => [id, index + 1]));
    const nextModules = state.modules.map((module) => ({
      ...module,
      sortOrder: orderMap.get(module.id) ?? module.sortOrder
    }));
    dispatch({ type: "SET_MODULES", payload: nextModules });
  }, [state.modules]);

  const toggleModuleActive = useCallback(async (moduleId: string, isActive: boolean) => {
    dispatch({
      type: "SET_MODULES",
      payload: state.modules.map((module) => (module.id === moduleId ? { ...module, isActive } : module))
    });
  }, [state.modules]);

  const deleteModule = useCallback(async (moduleId: string, hardDelete = false) => {
    if (hardDelete) {
      dispatch({ type: "SET_MODULES", payload: state.modules.filter((module) => module.id !== moduleId) });
      return;
    }

    await toggleModuleActive(moduleId, false);
  }, [state.modules, toggleModuleActive]);

  const importModules = useCallback(async (payload: ImportFile, replaceExisting = false) => {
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

  const createGoal = useCallback(async (draft: {
    title: string;
    lifeArea: GoalRecord["lifeArea"];
    icon: string;
    type: GoalRecord["type"];
    targetMetric?: string;
    targetValue?: number;
    startingValue?: number;
    consistencyMetric?: string;
    consistencyTarget?: number;
    deadline?: string;
    priority: number;
    status?: GoalRecord["status"];
    moduleId?: string;
    context?: string;
    commitmentLevel?: string;
  }) => {
    if (!state.user) {
      return;
    }

    const goal = createLocalGoal(state.user.id, {
      ...draft,
      status: draft.status ?? "active"
    });

    dispatch({ type: "SET_GOALS", payload: [...state.goals, goal] });
    dispatch({ type: "SET_GOAL_MILESTONES", payload: [...state.goalMilestones, ...buildLocalGoalMilestones(goal)] });
  }, [state.goalMilestones, state.goals, state.user]);

  const updateGoal = useCallback(async (goalId: string, updates: Partial<GoalRecord>) => {
    dispatch({
      type: "SET_GOALS",
      payload: state.goals.map((goal) =>
        goal.id === goalId
          ? {
              ...goal,
              ...updates,
              updatedAt: new Date().toISOString()
            }
          : goal
      )
    });
  }, [state.goals]);

  const reorderGoals = useCallback(async (orderedIds: string[]) => {
    const orderMap = new Map(orderedIds.map((id, index) => [id, index + 1]));
    dispatch({
      type: "SET_GOALS",
      payload: state.goals.map((goal) => ({
        ...goal,
        priority: orderMap.get(goal.id) ?? goal.priority,
        updatedAt: new Date().toISOString()
      }))
    });
  }, [state.goals]);

  const getGoalMilestones = useCallback(
    (goalId: string) =>
      state.goalMilestones
        .filter((milestone) => milestone.goalId === goalId)
        .sort((left, right) => left.sortOrder - right.sortOrder),
    [state.goalMilestones]
  );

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
      } satisfies DashboardSnapshot;
    }

    return getDashboardSnapshot(state.user, state.modules, state.entries, cadence, date);
  }, [state.entries, state.modules, state.user]);

  const getCoachSnapshot = useCallback(
    (date = getTodayKey()) => buildCoachSnapshot(state.user, state.modules, state.entries, date),
    [state.entries, state.modules, state.user]
  );

  const refreshCoachSnapshot = useCallback(async (_date = getTodayKey(), _force = false) => undefined, []);
  const getWeeklyRetro = useCallback(
    (date = getTodayKey()) => buildWeeklyRetro(state.user, state.modules, state.entries, state.goals, date),
    [state.entries, state.goals, state.modules, state.user]
  );
  const refreshDailyPulse = useCallback(async (_date = getTodayKey(), _force = false) => undefined, []);
  const refreshWeeklyRetro = useCallback(async (_date = getTodayKey(), _force = false) => undefined, []);
  const ensureCoachWorkspace = useCallback(async () => undefined, []);
  const sendCoachMessage = useCallback(async () => {
    throw new Error("Coach chat needs the live backend. Local mode supports deterministic coaching only.");
  }, []);
  const applyCoachProposal = useCallback(async () => {
    throw new Error("Coach proposals are only available in live mode.");
  }, []);
  const rejectCoachProposal = useCallback(async () => undefined, []);

  const startOnboardingPlan = useCallback(async (seed: OnboardingPlanSeed, origin: "onboarding" | "replan" = "onboarding") => {
    const plan = buildPlanDraft(seed, origin);
    dispatch({
      type: "SET_PLAN_DRAFTS",
      payload: [plan, ...state.coachPlanDrafts.filter((item) => item.id !== plan.id)]
    });
    return plan;
  }, [state.coachPlanDrafts]);

  const acceptPlanDraft = useCallback(async (planDraftId: string) => {
    if (!state.user) {
      return;
    }
    const user = state.user;

    const draft = state.coachPlanDrafts.find((item) => item.id === planDraftId);
    if (!draft) {
      return;
    }

    const createdAt = new Date().toISOString();
    const nextModules = draft.modules.map((planModule, index) =>
      createModuleFromDefinition(
        user.id,
        {
          ...planModule.moduleDraft,
          weight: planModule.weight
        },
        state.modules.length + index + 1,
        false
      )
    );
    const nextGoals = draft.modules.map((planModule, index) =>
      createLocalGoal(user.id, {
        ...planModule.goalDraft,
        moduleId: nextModules[index]?.id,
        status: planModule.goalDraft.status ?? "active"
      })
    );

    dispatch({ type: "SET_MODULES", payload: [...state.modules, ...nextModules] });
    dispatch({ type: "SET_GOALS", payload: [...state.goals, ...nextGoals] });
    dispatch({
      type: "SET_GOAL_MILESTONES",
      payload: [...state.goalMilestones, ...nextGoals.flatMap(buildLocalGoalMilestones)]
    });
    dispatch({
      type: "SET_PLAN_DRAFTS",
      payload: state.coachPlanDrafts.map((item) =>
        item.id === planDraftId
          ? {
              ...item,
              status: "accepted",
              acceptedAt: createdAt,
              updatedAt: createdAt
            }
          : item
      )
    });
    dispatch({
      type: "SET_COACH_MEMORY",
      payload: {
        activePriorities: nextGoals.map((goal) => goal.title),
        acceptedProposalTitles: state.coachMemory?.acceptedProposalTitles ?? [],
        recentInterventionTitles: state.coachMemory?.recentInterventionTitles ?? [],
        latestPlanSummary: draft.summary,
        tonePreference: state.coachMemory?.tonePreference,
        updatedAt: createdAt
      }
    });
  }, [state.coachMemory, state.coachPlanDrafts, state.goalMilestones, state.goals, state.modules, state.user]);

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

  const resetAppState = useCallback(async () => {
    await AsyncStorage.removeItem(STORAGE_KEYS.appState);
    await AsyncStorage.removeItem(STORAGE_KEYS.authOnboardingSeen);
    dispatch({ type: "HYDRATE", payload: emptyPersistedState });
  }, []);

  const seedAuthenticatedScenario = useCallback(async () => {
    const payload = createE2EAuthenticatedState();
    await AsyncStorage.setItem(STORAGE_KEYS.appState, JSON.stringify(payload));
    await AsyncStorage.setItem(STORAGE_KEYS.authOnboardingSeen, "1");
    dispatch({ type: "HYDRATE", payload });
  }, []);

  const getStateSnapshot = useCallback(
    () =>
      ({
        user: state.user,
        modules: state.modules,
        entries: state.entries,
        goals: state.goals,
        goalMilestones: state.goalMilestones,
        coachPlanDrafts: state.coachPlanDrafts,
        coachMemory: state.coachMemory,
        offlineQueue: state.offlineQueue
      }) satisfies LocalPersistedState,
    [state.coachMemory, state.coachPlanDrafts, state.entries, state.goalMilestones, state.goals, state.modules, state.offlineQueue, state.user]
  );

  useEffect(() => {
    registerE2ERuntime({
      resetAppState,
      seedAuthenticatedScenario,
      getAppState: getStateSnapshot,
      markAuthOnboardingSeen: async () => {
        await AsyncStorage.setItem(STORAGE_KEYS.authOnboardingSeen, "1");
      }
    });
  }, [getStateSnapshot, resetAppState, seedAuthenticatedScenario]);

  const value = useMemo(() => ({
    isReady: state.isReady,
    isAuthenticated: state.isAuthenticated,
    blockingError: null,
    isOnline: state.isOnline,
    user: state.user,
    modules: state.modules,
    entries: state.entries,
    goals: state.goals,
    offlineQueue: state.offlineQueue,
    coachThread: state.user
      ? ({
          id: "local_coach_thread",
          kind: "primary",
          title: "Coach",
          status: "active",
          createdAt: state.user.createdAt,
          updatedAt: state.coachMemory?.updatedAt ?? state.user.createdAt
        } satisfies CoachThreadRecord)
      : null,
    coachMessages: [],
    coachProposals: [],
    coachPlanDrafts: state.coachPlanDrafts,
    coachMemory: state.coachMemory,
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
    createGoal,
    updateGoal,
    reorderGoals,
    getGoalMilestones,
    drainOfflineQueue,
    getDashboardData,
    getCoachSnapshot,
    getWeeklyRetro,
    refreshCoachSnapshot,
    refreshDailyPulse,
    refreshWeeklyRetro,
    ensureCoachWorkspace,
    sendCoachMessage,
    applyCoachProposal,
    rejectCoachProposal,
    startOnboardingPlan,
    acceptPlanDraft,
    getModuleTrendData,
    getLifeTrendData,
    getFieldTrendData,
    getRecentEntries
  }), [
    acceptPlanDraft,
    applyCoachProposal,
    createModule,
    createGoal,
    deleteModule,
    drainOfflineQueue,
    getCoachSnapshot,
    getDashboardData,
    getFieldTrendData,
    getLifeTrendData,
    getModuleTrendData,
    getGoalMilestones,
    getRecentEntries,
    getWeeklyRetro,
    importModules,
    ensureCoachWorkspace,
    quickLog,
    refreshDailyPulse,
    refreshCoachSnapshot,
    refreshWeeklyRetro,
    rejectCoachProposal,
    reorderGoals,
    reorderModules,
    sendCoachMessage,
    setConnectivity,
    signIn,
    signOut,
    signUp,
    startOnboardingPlan,
    state.entries,
    state.goals,
    state.isAuthenticated,
    state.isOnline,
    state.isReady,
    state.modules,
    state.offlineQueue,
    state.coachMemory,
    state.coachPlanDrafts,
    state.user,
    toggleModuleActive,
    updateGoal,
    updateModule,
    updateProfile,
    updateSettings,
    upsertEntry
  ]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
