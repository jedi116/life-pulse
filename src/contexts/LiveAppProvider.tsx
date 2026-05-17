import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAuth as useClerkAuth, useClerk, useUser } from "@clerk/expo";
import { useAction, useConvexAuth, useMutation, useQuery } from "convex/react";

import { AppContext } from "./appContextShared";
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
import { buildPlanDraft } from "../coaching/goalPlanning";
import { buildCoachSnapshot } from "../coaching/dailyPulse";
import { buildWeeklyRetro } from "../coaching/weeklyRetro";
import { clearAuthBootstrapHint, consumeAuthBootstrapHint } from "../lib/authBootstrap";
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
  GoalMilestoneRecord,
  GoalRecord,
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

function mapGoal(goal: Doc<"goals"> & { progressLabel?: string }): GoalRecord {
  return {
    id: String(goal._id),
    userId: String(goal.userId),
    title: goal.title,
    lifeArea: goal.lifeArea,
    icon: goal.icon,
    type: goal.type,
    targetMetric: goal.targetMetric,
    targetValue: goal.targetValue,
    startingValue: goal.startingValue,
    consistencyMetric: goal.consistencyMetric,
    consistencyTarget: goal.consistencyTarget,
    deadline: goal.deadline,
    priority: goal.priority,
    status: goal.status,
    moduleId: goal.moduleId ? String(goal.moduleId) : undefined,
    context: goal.context,
    commitmentLevel: goal.commitmentLevel,
    progressPercent: goal.progressPercent,
    progressLabel: goal.progressLabel,
    createdAt: goal.createdAt,
    achievedAt: goal.achievedAt,
    updatedAt: goal.updatedAt
  };
}

function mapMilestone(milestone: Doc<"goalMilestones">): GoalMilestoneRecord {
  return {
    id: String(milestone._id),
    goalId: String(milestone.goalId),
    userId: String(milestone.userId),
    title: milestone.title,
    targetValue: milestone.targetValue,
    achieved: milestone.achieved,
    achievedAt: milestone.achievedAt,
    sortOrder: milestone.sortOrder
  };
}

function mapCoachSnapshot(snapshot: Doc<"coachSnapshots">): CoachSnapshot {
  return {
    date: snapshot.date,
    source: snapshot.source,
    headline: snapshot.headline,
    summary: snapshot.summary,
    focusItems: snapshot.focusItems,
    weeklyInsight: snapshot.weeklyInsight
  };
}

function mapWeeklyRetro(snapshot: Doc<"coachSnapshots">): WeeklyRetroOutput {
  if (snapshot.weeklyRetro) {
    return {
      date: snapshot.date,
      source: snapshot.source,
      ...snapshot.weeklyRetro
    };
  }

  return {
    date: snapshot.date,
    source: snapshot.source,
    headline: snapshot.headline,
    summary: snapshot.summary,
    goalSummaries: [],
    nextFocusTitle: snapshot.weeklyInsight.title,
    nextFocusSummary: snapshot.weeklyInsight.summary,
    tone: snapshot.weeklyInsight.tone
  };
}

function mapThread(thread: Doc<"coachThreads"> | null | undefined): CoachThreadRecord | null {
  if (!thread) {
    return null;
  }

  return {
    id: String(thread._id),
    kind: thread.kind,
    title: thread.title,
    status: thread.status,
    createdAt: thread.createdAt,
    updatedAt: thread.updatedAt
  };
}

function mapMessage(message: Doc<"coachMessages">): CoachThreadMessage {
  return {
    id: String(message._id),
    threadId: String(message.threadId),
    role: message.role,
    body: message.body,
    proposalIds: message.proposalIds.map(String),
    createdAt: message.createdAt
  };
}

function mapProposal(proposal: Doc<"coachProposals">): CoachProposal {
  return {
    id: String(proposal._id),
    threadId: String(proposal.threadId),
    type: proposal.type,
    status: proposal.status,
    title: proposal.title,
    summary: proposal.summary,
    payload: proposal.payload as CoachProposal["payload"],
    createdAt: proposal.createdAt,
    updatedAt: proposal.updatedAt,
    appliedAt: proposal.appliedAt,
    rejectedAt: proposal.rejectedAt,
    errorMessage: proposal.errorMessage
  };
}

function mapPlanDraft(planDraft: Doc<"coachPlanDrafts">): CoachPlanDraft {
  return planDraft.plan as CoachPlanDraft;
}

function mapCoachMemory(memory: Doc<"coachMemory"> | null | undefined): CoachMemorySnapshot | null {
  if (!memory) {
    return null;
  }

  return {
    userId: String(memory.userId),
    activePriorities: memory.activePriorities,
    acceptedProposalTitles: memory.acceptedProposalTitles,
    recentInterventionTitles: memory.recentInterventionTitles,
    latestPlanSummary: memory.latestPlanSummary,
    tonePreference: memory.tonePreference,
    updatedAt: memory.updatedAt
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
  const workspaceEnsureKeyRef = useRef<string | null>(null);
  const dailyGenerationKeyRef = useRef<string | null>(null);
  const weeklyGenerationKeyRef = useRef<string | null>(null);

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
  const createRemoteGoal = useMutation(api.goals.createGoal);
  const updateRemoteGoal = useMutation(api.goals.updateGoal);
  const reorderRemoteGoals = useMutation(api.goals.reorderGoals);
  const ensureRemoteWorkspace = useMutation(api.coach.ensureWorkspace);
  const applyRemoteProposal = useMutation(api.coach.applyProposal);
  const rejectRemoteProposal = useMutation(api.coach.rejectProposal);
  const acceptRemotePlanDraft = useMutation(api.coach.acceptPlanDraft);
  const prepareLiveE2EState = useMutation(api.dev.prepareE2EState);
  const generateCoachDailyPulse = useAction(api.coachNode.generateDailyPulse);
  const generateCoachWeeklyRetro = useAction(api.coachNode.generateWeeklyRetro);
  const sendRemoteCoachMessage = useAction(api.coachNode.sendCoachMessage);
  const startRemotePlanDraft = useAction(api.coachNode.startPlanDraft);

  const currentUserDoc = useQuery(api.users.getCurrent, convexAuth.isAuthenticated ? {} : "skip");
  const hasConvexUser = currentUserDoc !== undefined && currentUserDoc !== null;
  const moduleDocs = useQuery(api.modules.listForCurrentUser, hasConvexUser ? {} : "skip");
  const entryDocs = useQuery(api.entries.listForCurrentUser, hasConvexUser ? {} : "skip");
  const goalDocs = useQuery(api.goals.listForCurrentUser, hasConvexUser ? { date: getTodayKey() } : "skip");
  const milestoneDocs = useQuery(api.goals.listAllMilestonesForCurrentUser, hasConvexUser ? {} : "skip");
  const coachSnapshotDoc = useQuery(api.coach.getLatestDailyPulse, hasConvexUser ? { date: getTodayKey() } : "skip");
  const weeklyRetroDoc = useQuery(api.coach.getLatestWeeklyRetro, hasConvexUser ? { date: getTodayKey() } : "skip");
  const coachThreadDoc = useQuery(api.coach.getActiveThread, hasConvexUser ? {} : "skip");
  const coachMessageDocs = useQuery(api.coach.listMessagesForActiveThread, hasConvexUser ? {} : "skip");
  const coachProposalDocs = useQuery(api.coach.listProposalsForCurrentUser, hasConvexUser ? {} : "skip");
  const coachPlanDraftDocs = useQuery(api.coach.listPlanDraftsForCurrentUser, hasConvexUser ? {} : "skip");
  const coachMemoryDoc = useQuery(api.coach.getCoachMemory, hasConvexUser ? {} : "skip");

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

    if (!convexAuth.isAuthenticated || currentUserDoc === undefined) {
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
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      planSeed: hint?.planSeed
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
  const goals = useMemo(() => (goalDocs ?? []).map((goal: Doc<"goals"> & { progressLabel?: string }) => mapGoal(goal)), [goalDocs]);
  const milestones = useMemo(() => milestoneDocs ?? [], [milestoneDocs]);
  const coachThread = useMemo(() => mapThread(coachThreadDoc ?? null), [coachThreadDoc]);
  const coachMessages = useMemo(() => (coachMessageDocs ?? []).map(mapMessage), [coachMessageDocs]);
  const coachProposals = useMemo(() => (coachProposalDocs ?? []).map(mapProposal), [coachProposalDocs]);
  const coachPlanDrafts = useMemo(() => (coachPlanDraftDocs ?? []).map(mapPlanDraft), [coachPlanDraftDocs]);
  const coachMemory = useMemo(() => mapCoachMemory(coachMemoryDoc ?? null), [coachMemoryDoc]);

  const isReady =
    clerkLoaded &&
    !convexAuth.isLoading &&
    !bootstrapping &&
    (Boolean(blockingError) ||
      (!waitingForConvexSession &&
        (!convexAuth.isAuthenticated ||
          (hasConvexUser && moduleDocs !== undefined && entryDocs !== undefined && goalDocs !== undefined))));

  useEffect(() => {
    if (!hasConvexUser || !user) {
      workspaceEnsureKeyRef.current = null;
      return;
    }

    const workspaceKey = user.id;
    if (workspaceEnsureKeyRef.current === workspaceKey) {
      return;
    }

    workspaceEnsureKeyRef.current = workspaceKey;
    void ensureRemoteWorkspace({});
  }, [ensureRemoteWorkspace, hasConvexUser, user]);

  useEffect(() => {
    const todayKey = getTodayKey();

    if (!hasConvexUser || !user) {
      dailyGenerationKeyRef.current = null;
      weeklyGenerationKeyRef.current = null;
      return;
    }

    if (coachSnapshotDoc === undefined || weeklyRetroDoc === undefined) {
      return;
    }

    const requestKey = `${user.id}:${todayKey}`;
    if (!coachSnapshotDoc && dailyGenerationKeyRef.current !== requestKey) {
      dailyGenerationKeyRef.current = requestKey;
      void generateCoachDailyPulse({ date: todayKey });
    }

    if (!weeklyRetroDoc && weeklyGenerationKeyRef.current !== requestKey) {
      weeklyGenerationKeyRef.current = requestKey;
      void generateCoachWeeklyRetro({ date: todayKey });
    }
  }, [coachSnapshotDoc, generateCoachDailyPulse, generateCoachWeeklyRetro, hasConvexUser, user, weeklyRetroDoc]);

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

  const createGoal = useCallback(async (draft: CoachGoalDraft) => {
    await createRemoteGoal({
      draft: {
        ...draft,
        moduleId: draft.moduleId ? (draft.moduleId as never) : undefined
      }
    });
  }, [createRemoteGoal]);

  const updateGoal = useCallback(async (goalId: string, updates: Partial<GoalRecord>) => {
    await updateRemoteGoal({
      goalId: goalId as never,
      title: updates.title,
      icon: updates.icon,
      targetMetric: updates.targetMetric,
      targetValue: updates.targetValue,
      startingValue: updates.startingValue,
      consistencyMetric: updates.consistencyMetric,
      consistencyTarget: updates.consistencyTarget,
      deadline: updates.deadline,
      priority: updates.priority,
      status: updates.status,
      moduleId: updates.moduleId ? (updates.moduleId as never) : undefined,
      context: updates.context,
      commitmentLevel: updates.commitmentLevel
    });
  }, [updateRemoteGoal]);

  const reorderGoals = useCallback(async (orderedIds: string[]) => {
    await reorderRemoteGoals({
      orderedIds: orderedIds as never
    });
  }, [reorderRemoteGoals]);

  const getGoalMilestones = useCallback(
    (goalId: string) =>
      milestones
        .filter((milestone: GoalMilestoneRecord) => milestone.goalId === goalId)
        .sort((left: GoalMilestoneRecord, right: GoalMilestoneRecord) => left.sortOrder - right.sortOrder),
    [milestones]
  );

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

  const getCoachSnapshot = useCallback(
    (date = getTodayKey()) => {
      if (coachSnapshotDoc && coachSnapshotDoc.date === date) {
        return mapCoachSnapshot(coachSnapshotDoc);
      }

      return buildCoachSnapshot(user, modules, entries, date);
    },
    [coachSnapshotDoc, entries, modules, user]
  );

  const getWeeklyRetro = useCallback(
    (date = getTodayKey()) => {
      if (weeklyRetroDoc && weeklyRetroDoc.date === date) {
        return mapWeeklyRetro(weeklyRetroDoc);
      }

      return buildWeeklyRetro(user, modules, entries, goals, date);
    },
    [entries, goals, modules, user, weeklyRetroDoc]
  );

  const refreshCoachSnapshot = useCallback(async (date = getTodayKey(), force = false) => {
    if (!hasConvexUser) {
      return;
    }

    await generateCoachDailyPulse({
      date,
      force
    });
  }, [generateCoachDailyPulse, hasConvexUser]);

  const refreshDailyPulse = useCallback(async (date = getTodayKey(), force = false) => {
    await refreshCoachSnapshot(date, force);
  }, [refreshCoachSnapshot]);

  const refreshWeeklyRetro = useCallback(async (date = getTodayKey(), force = false) => {
    if (!hasConvexUser) {
      return;
    }

    await generateCoachWeeklyRetro({
      date,
      force
    });
  }, [generateCoachWeeklyRetro, hasConvexUser]);

  const ensureCoachWorkspace = useCallback(async () => {
    if (!hasConvexUser) {
      return;
    }

    await ensureRemoteWorkspace({});
  }, [ensureRemoteWorkspace, hasConvexUser]);

  const sendCoachMessage = useCallback(async (message: string, date = getTodayKey()) => {
    if (!isOnline) {
      throw new Error("The coach is offline right now. Reconnect to send a message.");
    }

    if (!hasConvexUser) {
      throw new Error("Sign in before messaging the coach.");
    }

    await sendRemoteCoachMessage({
      message,
      date
    });
  }, [hasConvexUser, isOnline, sendRemoteCoachMessage]);

  const applyCoachProposal = useCallback(async (proposalId: string) => {
    await applyRemoteProposal({
      proposalId: proposalId as never
    });
  }, [applyRemoteProposal]);

  const rejectCoachProposal = useCallback(async (proposalId: string) => {
    await rejectRemoteProposal({
      proposalId: proposalId as never
    });
  }, [rejectRemoteProposal]);

  const startOnboardingPlan = useCallback(async (seed: OnboardingPlanSeed, origin: "onboarding" | "replan" = "onboarding") => {
    if (!hasConvexUser) {
      return buildPlanDraft(seed, origin);
    }

    const remotePlan = await startRemotePlanDraft({
      seed,
      origin
    });

    return mapPlanDraft(remotePlan as never);
  }, [hasConvexUser, startRemotePlanDraft]);

  const acceptPlanDraft = useCallback(async (planDraftId: string) => {
    if (!hasConvexUser) {
      return;
    }

    await acceptRemotePlanDraft({
      planDraftId: planDraftId as never
    });
  }, [acceptRemotePlanDraft, hasConvexUser]);

  const getModuleTrendData = useCallback((moduleId: string, cadence: "daily" | "weekly", startDate: string, endDate: string) => {
    const module = modules.find((item: ModuleConfig) => item.id === moduleId);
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
    const module = modules.find((item: ModuleConfig) => item.id === moduleId);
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
    goals,
    offlineQueue: [],
    coachThread,
    coachMessages,
    coachProposals,
    coachPlanDrafts,
    coachMemory,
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
    blockingError,
    coachMemory,
    coachMessages,
    coachPlanDrafts,
    coachProposals,
    coachThread,
    convexAuth.isAuthenticated,
    createGoal,
    createModule,
    deleteModule,
    drainOfflineQueue,
    entries,
    ensureCoachWorkspace,
    getCoachSnapshot,
    getDashboardData,
    getFieldTrendData,
    getGoalMilestones,
    getLifeTrendData,
    getModuleTrendData,
    getRecentEntries,
    getWeeklyRetro,
    goals,
    importModules,
    isOnline,
    isReady,
    modules,
    quickLog,
    refreshCoachSnapshot,
    refreshDailyPulse,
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
    toggleModuleActive,
    updateGoal,
    updateModule,
    updateProfile,
    updateSettings,
    upsertEntry,
    user,
    hasActiveClerkSession
  ]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
