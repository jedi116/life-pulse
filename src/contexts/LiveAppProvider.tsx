import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAuth as useClerkAuth, useClerk, useUser } from "@clerk/expo";
import { useMutation, useQuery, useConvexAuth } from "convex/react";

import { AppContext } from "./appContextShared";
import { consumeAuthBootstrapHint, clearAuthBootstrapHint } from "../lib/authBootstrap";
import { markAuthOnboardingSeen as markLiveAuthOnboardingSeen } from "../lib/authOnboarding";
import { getTodayKey, isDateLocked } from "../lib/dateUtils";
import { registerE2ERuntime } from "../lib/e2eRuntime";
import {
  computeCompletion,
  getDashboardSnapshot,
  getFieldTrend,
  getLifeScoreTrend,
  getModuleTrend,
  getRecentEntriesForModule
} from "../lib/scoring";
import { normalizeUserSettings } from "../lib/userSettings";
import { api } from "../../convex/_generated/api";
import type { Doc } from "../../convex/_generated/dataModel";
import type {
  AppUser,
  EntryRecord,
  EntryValue,
  ImportFile,
  ModuleConfig,
  ModuleDraft
} from "../types";

function mapUser(user: Doc<"users">): AppUser {
  return {
    id: String(user._id),
    clerkId: user.clerkId,
    name: user.name,
    email: user.email,
    timezone: user.timezone,
    createdAt: user.createdAt,
    settings: normalizeUserSettings({
      ...user.settings,
      weekStartDay: user.settings.weekStartDay === 0 ? 0 : 1
    })
  };
}

function mapModule(module: Doc<"modules">): ModuleConfig {
  return {
    id: String(module._id),
    userId: String(module.userId),
    name: module.name,
    description: module.description,
    icon: module.icon,
    color: module.color,
    weight: module.weight,
    fields: module.fields,
    goals: module.goals,
    reminders: module.reminders,
    isActive: module.isActive,
    isBuiltIn: module.isBuiltIn,
    sortOrder: module.sortOrder,
    createdAt: module.createdAt,
    updatedAt: module.updatedAt
  };
}

function mapEntry(entry: Doc<"entries">): EntryRecord {
  return {
    id: String(entry._id),
    userId: String(entry.userId),
    moduleId: String(entry.moduleId),
    date: entry.date,
    values: entry.values,
    isComplete: entry.isComplete,
    completedAt: entry.completedAt,
    updatedAt: entry.updatedAt,
    lockedAt: entry.lockedAt
  };
}

export function LiveAppProvider({ children }: React.PropsWithChildren) {
  const { isLoaded: clerkLoaded, isSignedIn } = useClerkAuth();
  const { signOut: clerkSignOut } = useClerk();
  const { user: clerkUser } = useUser();
  const convexAuth = useConvexAuth();
  const [isOnline, setIsOnline] = useState(true);
  const [bootstrapping, setBootstrapping] = useState(false);
  const [blockingError, setBlockingError] = useState<string | null>(null);
  const bootstrapKeyRef = useRef<string | null>(null);

  const ensureCurrentUser = useMutation(api.users.ensureCurrent);
  const updateRemoteProfile = useMutation(api.users.updateProfile);
  const updateRemoteSettings = useMutation(api.users.updateSettings);
  const createRemoteModule = useMutation(api.modules.createModule);
  const updateRemoteModule = useMutation(api.modules.updateModule);
  const reorderRemoteModules = useMutation(api.modules.reorderModules);
  const toggleRemoteModule = useMutation(api.modules.toggleModuleActive);
  const deleteRemoteModule = useMutation(api.modules.deleteModule);
  const importRemoteModules = useMutation(api.modules.importModules);
  const upsertRemoteEntry = useMutation(api.entries.upsertEntry);
  const prepareLiveE2EState = useMutation(api.dev.prepareE2EState);

  const currentUserDoc = useQuery(api.users.getCurrent, convexAuth.isAuthenticated ? {} : "skip");
  const hasConvexUser = currentUserDoc !== undefined && currentUserDoc !== null;
  const moduleDocs = useQuery(api.modules.listForCurrentUser, hasConvexUser ? {} : "skip");
  const entryDocs = useQuery(api.entries.listForCurrentUser, hasConvexUser ? {} : "skip");
  const hasActiveClerkSession = clerkLoaded && isSignedIn;
  const waitingForConvexSession = hasActiveClerkSession && !convexAuth.isAuthenticated;

  useEffect(() => {
    if (!waitingForConvexSession) {
      setBlockingError(null);
      return;
    }

    const timer = setTimeout(() => {
      setBlockingError(
        "Clerk signed in, but Convex never accepted the session. Usually this means the Clerk Convex integration or JWT template is not active. In Clerk, open Apps setup > Convex, activate the integration, restart `npx convex dev`, then sign out and sign back in."
      );
    }, 6000);

    return () => clearTimeout(timer);
  }, [waitingForConvexSession]);

  useEffect(() => {
    if (!clerkLoaded || !isSignedIn || !clerkUser) {
      bootstrapKeyRef.current = null;
      setBootstrapping(false);
      return;
    }

    if (!convexAuth.isAuthenticated) {
      return;
    }

    if (currentUserDoc === undefined) {
      return;
    }

    if (currentUserDoc) {
      bootstrapKeyRef.current = clerkUser.id;
      setBlockingError(null);
      return;
    }

    const bootstrapKey = clerkUser.id;
    if (bootstrapKeyRef.current === bootstrapKey) {
      return;
    }

    bootstrapKeyRef.current = bootstrapKey;
    const hint = consumeAuthBootstrapHint();
    setBootstrapping(true);
    setBlockingError(null);

    void ensureCurrentUser({
      name: hint?.name ?? clerkUser.fullName ?? undefined,
      email: hint?.email ?? clerkUser.primaryEmailAddress?.emailAddress ?? undefined,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
    })
      .catch((error) => {
        bootstrapKeyRef.current = null;
        setBlockingError(error instanceof Error ? error.message : "We couldn't finish setting up your account.");
      })
      .finally(() => {
        clearAuthBootstrapHint();
        setBootstrapping(false);
      });
  }, [clerkLoaded, clerkUser, convexAuth.isAuthenticated, currentUserDoc, ensureCurrentUser, isSignedIn]);

  const user = useMemo(() => (currentUserDoc ? mapUser(currentUserDoc) : null), [currentUserDoc]);
  const modules = useMemo(() => (moduleDocs ?? []).map(mapModule), [moduleDocs]);
  const entries = useMemo(() => (entryDocs ?? []).map(mapEntry), [entryDocs]);

  const isReady =
    clerkLoaded &&
    !convexAuth.isLoading &&
    !bootstrapping &&
    (Boolean(blockingError) ||
      (!waitingForConvexSession &&
        (!convexAuth.isAuthenticated || (hasConvexUser && moduleDocs !== undefined && entryDocs !== undefined))));

  const signIn = useCallback(async () => {
    throw new Error("Use Clerk-powered sign in.");
  }, []);

  const signUp = useCallback(async () => {
    throw new Error("Use Clerk-powered sign up.");
  }, []);

  const signOut = useCallback(async () => {
    clearAuthBootstrapHint();
    await clerkSignOut();
  }, [clerkSignOut]);

  const setConnectivity = useCallback((value: boolean) => {
    setIsOnline((current) => (current === value ? current : value));
  }, []);

  const upsertEntry = useCallback(async (moduleId: string, date: string, values: EntryValue[]) => {
    if (!user) {
      return;
    }

    if (isDateLocked(date, user.settings.strictMode)) {
      throw new Error("This entry is locked. Strict Mode prevents editing past entries.");
    }

    await upsertRemoteEntry({
      moduleId: moduleId as never,
      date,
      values
    });
  }, [upsertRemoteEntry, user]);

  const quickLog = useCallback(async (moduleId: string, date: string, fieldId: string, value: EntryValue["value"]) => {
    await upsertEntry(moduleId, date, [{ fieldId, value }]);
  }, [upsertEntry]);

  const updateProfile = useCallback(async (updates: Partial<Pick<AppUser, "name" | "timezone">>) => {
    await updateRemoteProfile(updates);
  }, [updateRemoteProfile]);

  const updateSettings = useCallback(async (updates: Partial<AppUser["settings"]>) => {
    await updateRemoteSettings({ settings: updates });
  }, [updateRemoteSettings]);

  const createModule = useCallback(async (draft: ModuleDraft) => {
    await createRemoteModule({ draft });
  }, [createRemoteModule]);

  const updateModule = useCallback(async (moduleId: string, draft: ModuleDraft) => {
    await updateRemoteModule({
      moduleId: moduleId as never,
      draft
    });
  }, [updateRemoteModule]);

  const reorderModules = useCallback(async (orderedIds: string[]) => {
    await reorderRemoteModules({
      orderedIds: orderedIds as never
    });
  }, [reorderRemoteModules]);

  const toggleModuleActive = useCallback(async (moduleId: string, isActive: boolean) => {
    await toggleRemoteModule({
      moduleId: moduleId as never,
      isActive
    });
  }, [toggleRemoteModule]);

  const deleteModule = useCallback(async (moduleId: string, hardDelete = false) => {
    await deleteRemoteModule({
      moduleId: moduleId as never,
      hardDelete
    });
  }, [deleteRemoteModule]);

  const importModules = useCallback(async (payload: ImportFile, replaceExisting = false) => {
    const imported = payload.type === "module_bundle" ? payload.modules ?? [] : payload.module ? [payload.module] : [];
    await importRemoteModules({
      modules: imported,
      replaceExisting
    });
  }, [importRemoteModules]);

  const drainOfflineQueue = useCallback(() => undefined, []);

  const getDashboardData = useCallback((cadence: "daily" | "weekly", date = getTodayKey()) => {
    if (!user) {
      return {
        lifeScore: 0,
        trend: 0,
        modules: [],
        incompleteModules: []
      };
    }

    return getDashboardSnapshot(user, modules, entries, cadence, date);
  }, [entries, modules, user]);

  const getModuleTrendData = useCallback((moduleId: string, cadence: "daily" | "weekly", startDate: string, endDate: string) => {
    const module = modules.find((item) => item.id === moduleId);
    if (!module || !user) {
      return [];
    }

    return getModuleTrend(module, entries, user.settings.weekStartDay, cadence, startDate, endDate);
  }, [entries, modules, user]);

  const getLifeTrendData = useCallback((cadence: "daily" | "weekly", startDate: string, endDate: string) => {
    if (!user) {
      return [];
    }

    return getLifeScoreTrend(user, modules, entries, cadence, startDate, endDate);
  }, [entries, modules, user]);

  const getFieldTrendData = useCallback((moduleId: string, fieldId: string, startDate: string, endDate: string) => {
    const module = modules.find((item) => item.id === moduleId);
    if (!module) {
      return [];
    }

    return getFieldTrend(module, fieldId, entries, startDate, endDate);
  }, [entries, modules]);

  const getRecentEntries = useCallback((moduleId: string, days = 7) => getRecentEntriesForModule(moduleId, entries, days), [entries]);

  const resetRuntimeState = useCallback(async () => {
    clearAuthBootstrapHint();
    await clerkSignOut();
  }, [clerkSignOut]);

  const seedRuntimeState = useCallback(async () => {
    if (!hasActiveClerkSession) {
      throw new Error("Sign in before preparing live E2E state.");
    }

    await prepareLiveE2EState({
      scenario: "seeded",
      anchorDate: getTodayKey()
    });
  }, [hasActiveClerkSession, prepareLiveE2EState]);

  const getStateSnapshot = useCallback(
    () => ({
      user,
      modules,
      entries,
      offlineQueue: []
    }),
    [entries, modules, user]
  );

  useEffect(() => {
    registerE2ERuntime({
      resetAppState: resetRuntimeState,
      seedAuthenticatedScenario: seedRuntimeState,
      getAppState: getStateSnapshot,
      markAuthOnboardingSeen: markLiveAuthOnboardingSeen,
      prepareLiveScenario: async (scenario, anchorDate) => {
        if (!hasActiveClerkSession) {
          throw new Error("Sign in before preparing live E2E state.");
        }

        await prepareLiveE2EState({
          scenario,
          anchorDate
        });
      }
    });
  }, [getStateSnapshot, hasActiveClerkSession, prepareLiveE2EState, resetRuntimeState, seedRuntimeState]);

  const value = useMemo(() => ({
    isReady,
    isAuthenticated: hasActiveClerkSession || convexAuth.isAuthenticated,
    blockingError,
    isOnline,
    user,
    modules,
    entries,
    offlineQueue: [],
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
    entries,
    getDashboardData,
    getFieldTrendData,
    getLifeTrendData,
    getModuleTrendData,
    getRecentEntries,
    importModules,
    isOnline,
    isReady,
    modules,
    quickLog,
    reorderModules,
    setConnectivity,
    signIn,
    signOut,
    signUp,
    toggleModuleActive,
    updateModule,
    updateProfile,
    updateSettings,
    upsertEntry,
    user,
    blockingError,
    hasActiveClerkSession,
    convexAuth.isAuthenticated
  ]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
