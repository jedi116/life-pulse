import { v } from "convex/values";

import { internalMutation, internalQuery, mutation, query } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { getCurrentUserRecord } from "./helpers/currentUser";
import { mapEntryDoc, mapGoalDoc, mapModuleDoc, mapUserDoc } from "./helpers/appMapping";
import { ensureUserCoachState, ensureCoachMemory } from "./helpers/coachState";
import { insertGoalFromDraft } from "./helpers/goalRecords";
import { calculateGoalProgress, refreshGoalProgressForGoal } from "./helpers/goalProgress";
import { insertModuleFromDefinition } from "./helpers/modules";
import {
  coachFocusItemValidator,
  coachKindValidator,
  coachPlanDraftStatusValidator,
  coachProposalStatusValidator,
  coachRunStatusValidator,
  coachSourceValidator,
  coachWeeklyInsightValidator,
  goalDraftValidator,
  onboardingPlanSeedValidator,
  weeklyRetroValidator
} from "./helpers/validators";
import { buildCoachSnapshot } from "../src/coaching/dailyPulse";
import { buildWeeklyRetro } from "../src/coaching/weeklyRetro";
import { getDashboardSnapshot } from "../src/lib/scoring";
import { getTodayKey } from "../src/lib/dateUtils";

const MAX_THREAD_MESSAGES = 40;

type DbCtx = Pick<QueryCtx | MutationCtx, "db">;

async function getActivePrimaryThread(ctx: DbCtx, userId: any) {
  return getActiveThreadDoc(ctx, userId);
}

async function getActiveThreadDoc(ctx: DbCtx, userId: any) {
  return ctx.db
    .query("coachThreads")
    .withIndex("by_user_kind_and_status", (query) =>
      query.eq("userId", userId).eq("kind", "primary").eq("status", "active")
    )
    .unique();
}

async function listMessagesForThread(ctx: DbCtx, threadId: any) {
  const messages = await ctx.db
    .query("coachMessages")
    .withIndex("by_thread", (query) => query.eq("threadId", threadId))
    .order("desc")
    .take(MAX_THREAD_MESSAGES);

  return messages.reverse();
}

async function appendAcceptedProposalTitle(ctx: MutationCtx, userId: any, title: string) {
  const memory = await ctx.db
    .query("coachMemory")
    .withIndex("by_user", (query) => query.eq("userId", userId))
    .unique();

  if (!memory) {
    await ensureCoachMemory(ctx as never, userId, undefined);
    return appendAcceptedProposalTitle(ctx, userId, title);
  }

  await ctx.db.patch(memory._id, {
    acceptedProposalTitles: [title, ...memory.acceptedProposalTitles].slice(0, 8),
    updatedAt: new Date().toISOString()
  });
}

function mapActiveGoals(goalDocs: any[], appUser: ReturnType<typeof mapUserDoc>, modules: ReturnType<typeof mapModuleDoc>[], entries: ReturnType<typeof mapEntryDoc>[], date: string) {
  return goalDocs
    .sort((left: any, right: any) => left.priority - right.priority)
    .filter((goal: any) => goal.status === "active")
    .map((goal: any) => {
      const mappedGoal = mapGoalDoc(goal);
      const progress = calculateGoalProgress(mappedGoal, appUser, modules, entries, date);

      return {
        ...mappedGoal,
        progressPercent: progress.progressPercent,
        progressLabel: progress.progressLabel
      };
    });
}

export const getLatestDailyPulse = query({
  args: {
    date: v.optional(v.string())
  },
  handler: async (ctx, args) => {
    const { user } = await getCurrentUserRecord(ctx);
    const date = args.date ?? getTodayKey();

    return ctx.db
      .query("coachSnapshots")
      .withIndex("by_user_kind_date", (query) =>
        query.eq("userId", user._id).eq("kind", "daily_pulse").eq("date", date)
      )
      .unique();
  }
});

export const getLatestWeeklyRetro = query({
  args: {
    date: v.optional(v.string())
  },
  handler: async (ctx, args) => {
    const { user } = await getCurrentUserRecord(ctx);
    const date = args.date ?? getTodayKey();

    return ctx.db
      .query("coachSnapshots")
      .withIndex("by_user_kind_date", (query) =>
        query.eq("userId", user._id).eq("kind", "weekly_retro").eq("date", date)
      )
      .unique();
  }
});

export const getActiveThread = query({
  args: {},
  handler: async (ctx) => {
    const { user } = await getCurrentUserRecord(ctx);
    return getActivePrimaryThread(ctx as never, user._id);
  }
});

export const listMessagesForActiveThread = query({
  args: {},
  handler: async (ctx) => {
    const { user } = await getCurrentUserRecord(ctx);
    const thread = await getActivePrimaryThread(ctx as never, user._id);
    if (!thread) {
      return [];
    }

    return listMessagesForThread(ctx as never, thread._id);
  }
});

export const listProposalsForCurrentUser = query({
  args: {
    status: v.optional(coachProposalStatusValidator)
  },
  handler: async (ctx, args) => {
    const { user } = await getCurrentUserRecord(ctx);
    const proposals = args.status
      ? await ctx.db
          .query("coachProposals")
          .withIndex("by_user_status", (query) => query.eq("userId", user._id).eq("status", args.status!))
          .collect()
      : await ctx.db
          .query("coachProposals")
          .withIndex("by_user_status", (query) => query.eq("userId", user._id).eq("status", "pending"))
          .collect();

    return proposals.sort((left, right) => (left.createdAt < right.createdAt ? 1 : -1));
  }
});

export const getCoachMemory = query({
  args: {},
  handler: async (ctx) => {
    const { user } = await getCurrentUserRecord(ctx);

    return ctx.db
      .query("coachMemory")
      .withIndex("by_user", (query) => query.eq("userId", user._id))
      .unique();
  }
});

export const listPlanDraftsForCurrentUser = query({
  args: {
    status: v.optional(coachPlanDraftStatusValidator)
  },
  handler: async (ctx, args) => {
    const { user } = await getCurrentUserRecord(ctx);
    const drafts = args.status
      ? await ctx.db
          .query("coachPlanDrafts")
          .withIndex("by_user_status", (query) => query.eq("userId", user._id).eq("status", args.status!))
          .collect()
      : await ctx.db
          .query("coachPlanDrafts")
          .withIndex("by_user", (query) => query.eq("userId", user._id))
          .collect();

    return drafts.sort((left, right) => (left.updatedAt < right.updatedAt ? 1 : -1));
  }
});

export const ensureWorkspace = mutation({
  args: {},
  handler: async (ctx) => {
    const { user } = await getCurrentUserRecord(ctx);
    await ensureUserCoachState(ctx, user._id, null);
    return {
      thread: await getActivePrimaryThread(ctx as never, user._id),
      memory: await ctx.db
        .query("coachMemory")
        .withIndex("by_user", (query) => query.eq("userId", user._id))
        .unique()
    };
  }
});

export const acceptPlanDraft = mutation({
  args: {
    planDraftId: v.id("coachPlanDrafts")
  },
  handler: async (ctx, args) => {
    const { user } = await getCurrentUserRecord(ctx);
    const planDraft = await ctx.db.get(args.planDraftId);

    if (!planDraft || planDraft.userId !== user._id) {
      throw new Error("Plan draft not found.");
    }

    if (planDraft.status !== "draft") {
      return planDraft;
    }

    const existingModules = await ctx.db
      .query("modules")
      .withIndex("by_user", (query) => query.eq("userId", user._id))
      .collect();

    if (existingModules.length === 0) {
      for (const [index, planModule] of planDraft.plan.modules.entries()) {
        const moduleId = await insertModuleFromDefinition(ctx, user._id, planModule.moduleDraft, index + 1, index < 3);
        await insertGoalFromDraft(ctx, user._id, planModule.goalDraft, moduleId);
      }
    }

    const now = new Date().toISOString();
    await ctx.db.patch(planDraft._id, {
      status: "accepted",
      acceptedAt: now,
      updatedAt: now,
      plan: {
        ...planDraft.plan,
        status: "accepted",
        acceptedAt: now,
        updatedAt: now
      }
    });

    await ensureCoachMemory(ctx, user._id, planDraft.summary);
    return ctx.db.get(planDraft._id);
  }
});

export const applyProposal = mutation({
  args: {
    proposalId: v.id("coachProposals")
  },
  handler: async (ctx, args) => {
    const { user } = await getCurrentUserRecord(ctx);
    const proposal = await ctx.db.get(args.proposalId);

    if (!proposal || proposal.userId !== user._id) {
      throw new Error("Proposal not found.");
    }

    if (proposal.status !== "pending") {
      return proposal;
    }

    const now = new Date().toISOString();

    if (proposal.type === "create_goal") {
      const payload = proposal.payload as {
        title: string;
        lifeArea: Parameters<typeof mapGoalDoc>[0]["lifeArea"];
        icon: string;
        type: Parameters<typeof mapGoalDoc>[0]["type"];
        targetMetric?: string;
        targetValue?: number;
        startingValue?: number;
        consistencyMetric?: string;
        consistencyTarget?: number;
        deadline?: string;
        priority: number;
        status?: Parameters<typeof mapGoalDoc>[0]["status"];
        moduleId?: string;
        context?: string;
        commitmentLevel?: string;
        moduleDraft?: Parameters<typeof insertModuleFromDefinition>[2];
      };
      let linkedModuleId = payload.moduleId ? (payload.moduleId as Id<"modules">) : undefined;

      if (payload.moduleDraft) {
        const existingModules = await ctx.db
          .query("modules")
          .withIndex("by_user", (query) => query.eq("userId", user._id))
          .collect();
        linkedModuleId = await insertModuleFromDefinition(
          ctx,
          user._id,
          payload.moduleDraft,
          existingModules.length + 1,
          false
        );
      }

      await insertGoalFromDraft(
        ctx,
        user._id,
        {
          title: payload.title,
          lifeArea: payload.lifeArea,
          icon: payload.icon,
          type: payload.type,
          targetMetric: payload.targetMetric,
          targetValue: payload.targetValue,
          startingValue: payload.startingValue,
          consistencyMetric: payload.consistencyMetric,
          consistencyTarget: payload.consistencyTarget,
          deadline: payload.deadline,
          priority: payload.priority,
          status: payload.status,
          context: payload.context,
          commitmentLevel: payload.commitmentLevel
        },
        linkedModuleId
      );
    } else if (proposal.type === "update_goal") {
      const payload = proposal.payload as {
        goalId: string;
        title: string;
        lifeArea: Parameters<typeof mapGoalDoc>[0]["lifeArea"];
        icon: string;
        type: Parameters<typeof mapGoalDoc>[0]["type"];
        targetMetric?: string;
        targetValue?: number;
        startingValue?: number;
        consistencyMetric?: string;
        consistencyTarget?: number;
        deadline?: string;
        priority: number;
        status?: Parameters<typeof mapGoalDoc>[0]["status"];
        moduleId?: string;
        context?: string;
        commitmentLevel?: string;
      };
      const goal = await ctx.db.get(payload.goalId as Id<"goals">);
      if (!goal || goal.userId !== user._id) {
        throw new Error("Goal not found.");
      }

      await ctx.db.patch(goal._id, {
        title: payload.title,
        lifeArea: payload.lifeArea,
        icon: payload.icon,
        type: payload.type,
        targetMetric: payload.targetMetric,
        targetValue: payload.targetValue,
        startingValue: payload.startingValue,
        consistencyMetric: payload.consistencyMetric,
        consistencyTarget: payload.consistencyTarget,
        deadline: payload.deadline,
        priority: payload.priority,
        status: payload.status ?? goal.status,
        moduleId: payload.moduleId ? (payload.moduleId as Id<"modules">) : goal.moduleId,
        context: payload.context,
        commitmentLevel: payload.commitmentLevel,
        updatedAt: now
      });

      const updatedGoal = await ctx.db.get(goal._id);
      if (updatedGoal) {
        await refreshGoalProgressForGoal(ctx, updatedGoal);
      }
    } else if (proposal.type === "reorder_goals") {
      const payload = proposal.payload as {
        orderedGoalIds: string[];
      };
      for (const [index, goalId] of payload.orderedGoalIds.entries()) {
        const goal = await ctx.db.get(goalId as Id<"goals">);
        if (!goal || goal.userId !== user._id) {
          continue;
        }

        await ctx.db.patch(goal._id, {
          priority: index + 1,
          updatedAt: now
        });
      }
    } else if (proposal.type === "upsert_module") {
      const payload = proposal.payload as {
        moduleId?: string;
        draft: Parameters<typeof insertModuleFromDefinition>[2];
      };
      if (payload.moduleId) {
        const module = await ctx.db.get(payload.moduleId as Id<"modules">);
        if (!module || module.userId !== user._id) {
          throw new Error("Module not found.");
        }

        await ctx.db.patch(module._id, {
          ...payload.draft,
          updatedAt: now
        });
      } else {
        const existingModules = await ctx.db
          .query("modules")
          .withIndex("by_user", (query) => query.eq("userId", user._id))
          .collect();
        await insertModuleFromDefinition(ctx, user._id, payload.draft, existingModules.length + 1, false);
      }
    } else if (proposal.type === "update_module_reminders") {
      const payload = proposal.payload as {
        moduleId: string;
        reminders: Parameters<typeof mapModuleDoc>[0]["reminders"];
      };
      const module = await ctx.db.get(payload.moduleId as Id<"modules">);
      if (!module || module.userId !== user._id) {
        throw new Error("Module not found.");
      }

      await ctx.db.patch(module._id, {
        reminders: payload.reminders,
        updatedAt: now
      });
    } else if (proposal.type === "transition_goal") {
      const payload = proposal.payload as {
        goalId: string;
        nextStatus: Parameters<typeof mapGoalDoc>[0]["status"];
        nextGoal?: Parameters<typeof insertGoalFromDraft>[2];
      };
      const goal = await ctx.db.get(payload.goalId as Id<"goals">);
      if (!goal || goal.userId !== user._id) {
        throw new Error("Goal not found.");
      }

      await ctx.db.patch(goal._id, {
        status: payload.nextStatus,
        achievedAt: payload.nextStatus === "achieved" ? now : goal.achievedAt,
        updatedAt: now
      });

      if (payload.nextGoal) {
        await insertGoalFromDraft(ctx, user._id, payload.nextGoal, goal.moduleId);
      }
    }

    await ctx.db.patch(proposal._id, {
      status: "applied",
      appliedAt: now,
      updatedAt: now
    });
    await appendAcceptedProposalTitle(ctx as never, user._id, proposal.title);

    return ctx.db.get(proposal._id);
  }
});

export const rejectProposal = mutation({
  args: {
    proposalId: v.id("coachProposals")
  },
  handler: async (ctx, args) => {
    const { user } = await getCurrentUserRecord(ctx);
    const proposal = await ctx.db.get(args.proposalId);

    if (!proposal || proposal.userId !== user._id) {
      throw new Error("Proposal not found.");
    }

    const now = new Date().toISOString();
    await ctx.db.patch(proposal._id, {
      status: "rejected",
      rejectedAt: now,
      updatedAt: now
    });

    return ctx.db.get(proposal._id);
  }
});

export const getDailyPulseContext = internalQuery({
  args: {
    date: v.string()
  },
  handler: async (ctx, args) => {
    const { user } = await getCurrentUserRecord(ctx);
    const [moduleDocs, entryDocs, goalDocs, existingSnapshot] = await Promise.all([
      ctx.db
        .query("modules")
        .withIndex("by_user", (query) => query.eq("userId", user._id))
        .collect(),
      ctx.db
        .query("entries")
        .withIndex("by_user_date", (query) => query.eq("userId", user._id))
        .collect(),
      ctx.db
        .query("goals")
        .withIndex("by_user_priority", (query) => query.eq("userId", user._id))
        .collect(),
      ctx.db
        .query("coachSnapshots")
        .withIndex("by_user_kind_date", (query) =>
          query.eq("userId", user._id).eq("kind", "daily_pulse").eq("date", args.date)
        )
        .unique()
    ]);

    const appUser = mapUserDoc(user);
    const modules = moduleDocs.map(mapModuleDoc);
    const entries = entryDocs.map(mapEntryDoc);
    const dailySnapshot = getDashboardSnapshot(appUser, modules, entries, "daily", args.date);
    const weeklySnapshot = getDashboardSnapshot(appUser, modules, entries, "weekly", args.date);
    const deterministicCoach = buildCoachSnapshot(appUser, modules, entries, args.date);
    const activeGoals = mapActiveGoals(goalDocs, appUser, modules, entries, args.date);

    return {
      userId: user._id,
      date: args.date,
      user: {
        id: appUser.id,
        name: appUser.name,
        timezone: appUser.timezone
      },
      dashboard: {
        lifeScore: dailySnapshot.lifeScore,
        trend: dailySnapshot.trend,
        incompleteModules: dailySnapshot.incompleteModules.map((module) => ({
          id: module.id,
          name: module.name,
          icon: module.icon
        }))
      },
      weekly: {
        lifeScore: weeklySnapshot.lifeScore,
        trend: weeklySnapshot.trend
      },
      modules: dailySnapshot.modules.map((moduleData) => ({
        id: moduleData.module.id,
        name: moduleData.module.name,
        icon: moduleData.module.icon,
        weight: moduleData.module.weight,
        dailyScore: moduleData.score,
        weeklyScore: weeklySnapshot.modules.find((item) => item.module.id === moduleData.module.id)?.score ?? moduleData.score,
        requiredRemaining: moduleData.requiredRemaining,
        goalsMetCount: moduleData.goalsMetCount,
        goalsTotalCount: moduleData.goalsTotalCount,
        streak: moduleData.streak.currentStreak,
        hasEntryToday: Boolean(moduleData.entry)
      })),
      activeGoals,
      deterministicCoach,
      existingSnapshot
    };
  }
});

export const getWeeklyRetroContext = internalQuery({
  args: {
    date: v.string()
  },
  handler: async (ctx, args) => {
    const { user } = await getCurrentUserRecord(ctx);
    const [moduleDocs, entryDocs, goalDocs, existingSnapshot] = await Promise.all([
      ctx.db
        .query("modules")
        .withIndex("by_user", (query) => query.eq("userId", user._id))
        .collect(),
      ctx.db
        .query("entries")
        .withIndex("by_user_date", (query) => query.eq("userId", user._id))
        .collect(),
      ctx.db
        .query("goals")
        .withIndex("by_user_priority", (query) => query.eq("userId", user._id))
        .collect(),
      ctx.db
        .query("coachSnapshots")
        .withIndex("by_user_kind_date", (query) =>
          query.eq("userId", user._id).eq("kind", "weekly_retro").eq("date", args.date)
        )
        .unique()
    ]);

    const appUser = mapUserDoc(user);
    const modules = moduleDocs.map(mapModuleDoc);
    const entries = entryDocs.map(mapEntryDoc);
    const mappedGoals = mapActiveGoals(goalDocs, appUser, modules, entries, args.date);
    const deterministicRetro = buildWeeklyRetro(appUser, modules, entries, mappedGoals, args.date);

    return {
      userId: user._id,
      date: args.date,
      user: {
        id: appUser.id,
        name: appUser.name,
        timezone: appUser.timezone
      },
      activeGoals: mappedGoals,
      deterministicRetro,
      existingSnapshot
    };
  }
});

export const getReplyContext = internalQuery({
  args: {
    userMessage: v.string(),
    date: v.string()
  },
  handler: async (ctx, args) => {
    const { user } = await getCurrentUserRecord(ctx);
    const [moduleDocs, entryDocs, goalDocs, thread, latestDailyPulse, latestWeeklyRetro] = await Promise.all([
      ctx.db
        .query("modules")
        .withIndex("by_user", (query) => query.eq("userId", user._id))
        .collect(),
      ctx.db
        .query("entries")
        .withIndex("by_user_date", (query) => query.eq("userId", user._id))
        .collect(),
      ctx.db
        .query("goals")
        .withIndex("by_user_priority", (query) => query.eq("userId", user._id))
        .collect(),
      getActivePrimaryThread(ctx as never, user._id),
      ctx.db
        .query("coachSnapshots")
        .withIndex("by_user_kind_date", (query) =>
          query.eq("userId", user._id).eq("kind", "daily_pulse").eq("date", args.date)
        )
        .unique(),
      ctx.db
        .query("coachSnapshots")
        .withIndex("by_user_kind_date", (query) =>
          query.eq("userId", user._id).eq("kind", "weekly_retro").eq("date", args.date)
        )
        .unique()
    ]);

    const appUser = mapUserDoc(user);
    const modules = moduleDocs.map(mapModuleDoc);
    const entries = entryDocs.map(mapEntryDoc);
    const activeGoals = mapActiveGoals(goalDocs, appUser, modules, entries, args.date);
    const messages = thread ? await listMessagesForThread(ctx as never, thread._id) : [];

    return {
      userId: user._id,
      date: args.date,
      user: appUser,
      modules,
      activeGoals,
      userMessage: args.userMessage,
      thread,
      messages: messages.map((message) => ({
        role: message.role,
        body: message.body,
        createdAt: message.createdAt
      })),
      latestDailyPulse,
      latestWeeklyRetro
    };
  }
});

export const ensureWorkspaceInternal = internalMutation({
  args: {},
  handler: async (ctx) => {
    const { user } = await getCurrentUserRecord(ctx);
    await ensureUserCoachState(ctx, user._id, null);
    return getActivePrimaryThread(ctx as never, user._id);
  }
});

export const storeCoachSnapshot = internalMutation({
  args: {
    userId: v.id("users"),
    date: v.string(),
    kind: coachKindValidator,
    source: coachSourceValidator,
    headline: v.string(),
    summary: v.string(),
    focusItems: v.array(coachFocusItemValidator),
    weeklyInsight: coachWeeklyInsightValidator,
    weeklyRetro: v.optional(weeklyRetroValidator),
    contextVersion: v.string(),
    model: v.optional(v.string()),
    inputHash: v.optional(v.string()),
    runStatus: coachRunStatusValidator,
    requestId: v.optional(v.string()),
    promptVersion: v.string(),
    latencyMs: v.optional(v.float64()),
    tokensInput: v.optional(v.float64()),
    tokensOutput: v.optional(v.float64()),
    errorMessage: v.optional(v.string()),
    startedAt: v.string(),
    completedAt: v.string()
  },
  handler: async (ctx, args) => {
    const existingSnapshot = await ctx.db
      .query("coachSnapshots")
      .withIndex("by_user_kind_date", (query) =>
        query.eq("userId", args.userId).eq("kind", args.kind).eq("date", args.date)
      )
      .unique();

    const snapshotPayload = {
      userId: args.userId,
      kind: args.kind,
      date: args.date,
      source: args.source,
      headline: args.headline,
      summary: args.summary,
      focusItems: args.focusItems,
      weeklyInsight: args.weeklyInsight,
      weeklyRetro: args.weeklyRetro,
      contextVersion: args.contextVersion,
      model: args.model,
      inputHash: args.inputHash,
      generatedAt: args.completedAt
    };

    let snapshotId = existingSnapshot?._id;
    if (existingSnapshot) {
      await ctx.db.patch(existingSnapshot._id, snapshotPayload);
    } else {
      snapshotId = await ctx.db.insert("coachSnapshots", snapshotPayload);
    }

    const runId = await ctx.db.insert("coachRuns", {
      userId: args.userId,
      kind: args.kind,
      date: args.date,
      status: args.runStatus,
      source: args.source,
      contextVersion: args.contextVersion,
      model: args.model,
      inputHash: args.inputHash,
      requestId: args.requestId,
      promptVersion: args.promptVersion,
      latencyMs: args.latencyMs,
      tokensInput: args.tokensInput,
      tokensOutput: args.tokensOutput,
      errorMessage: args.errorMessage,
      snapshotId,
      startedAt: args.startedAt,
      completedAt: args.completedAt
    });

    return {
      runId,
      snapshotId
    };
  }
});

export const storePlanDraft = internalMutation({
  args: {
    title: v.string(),
    summary: v.string(),
    origin: v.union(v.literal("onboarding"), v.literal("replan")),
    seed: onboardingPlanSeedValidator,
    plan: v.object({
      id: v.string(),
      origin: v.union(v.literal("onboarding"), v.literal("replan")),
      status: v.union(v.literal("draft"), v.literal("accepted"), v.literal("discarded")),
      title: v.string(),
      summary: v.string(),
      modules: v.array(
        v.object({
          lifeArea: v.union(
            v.literal("body_fitness"),
            v.literal("learn_grow"),
            v.literal("faith_spiritual"),
            v.literal("money_finances"),
            v.literal("mental_wellness"),
            v.literal("career_work"),
            v.literal("relationships"),
            v.literal("custom")
          ),
          goalTitle: v.string(),
          weight: v.float64(),
          moduleDraft: v.object({
            name: v.string(),
            icon: v.string(),
            color: v.string(),
            weight: v.float64(),
            description: v.optional(v.string()),
            fields: v.array(v.any()),
            goals: v.array(v.any()),
            reminders: v.array(v.any())
          }),
          goalDraft: goalDraftValidator,
          reminderSummary: v.array(v.string())
        })
      ),
      createdAt: v.string(),
      updatedAt: v.string(),
      acceptedAt: v.optional(v.string())
    })
  },
  handler: async (ctx, args) => {
    const { user } = await getCurrentUserRecord(ctx);
    const now = new Date().toISOString();

    const planDraftId = await ctx.db.insert("coachPlanDrafts", {
      userId: user._id,
      origin: args.origin,
      status: "draft",
      title: args.title,
      summary: args.summary,
      plan: args.plan,
      createdAt: now,
      updatedAt: now,
      acceptedAt: undefined
    });

    await ensureCoachMemory(ctx, user._id, args.summary);
    return ctx.db.get(planDraftId);
  }
});

export const storeAssistantReply = internalMutation({
  args: {
    userBody: v.string(),
    assistantBody: v.string(),
    proposalDrafts: v.array(
      v.object({
        type: v.union(
          v.literal("create_goal"),
          v.literal("update_goal"),
          v.literal("reorder_goals"),
          v.literal("upsert_module"),
          v.literal("update_module_reminders"),
          v.literal("transition_goal")
        ),
        title: v.string(),
        summary: v.string(),
        payload: v.any()
      })
    )
  },
  handler: async (ctx, args) => {
    const { user } = await getCurrentUserRecord(ctx);
    await ensureUserCoachState(ctx, user._id, null);
    const thread = await getActivePrimaryThread(ctx as never, user._id);
    if (!thread) {
      throw new Error("Coach thread not found.");
    }

    const now = new Date().toISOString();
    const userMessage = await ctx.db.insert("coachMessages", {
      userId: user._id,
      threadId: thread._id,
      role: "user",
      body: args.userBody,
      proposalIds: [],
      createdAt: now
    });

    const proposalIds = [];
    for (const proposal of args.proposalDrafts) {
      const proposalId = await ctx.db.insert("coachProposals", {
        userId: user._id,
        threadId: thread._id,
        type: proposal.type,
        status: "pending",
        title: proposal.title,
        summary: proposal.summary,
        payload: proposal.payload,
        errorMessage: undefined,
        createdAt: now,
        updatedAt: now,
        appliedAt: undefined,
        rejectedAt: undefined
      });
      proposalIds.push(proposalId);
    }

    const assistantMessage = await ctx.db.insert("coachMessages", {
      userId: user._id,
      threadId: thread._id,
      role: "assistant",
      body: args.assistantBody,
      proposalIds,
      createdAt: now
    });

    await ctx.db.patch(thread._id, {
      updatedAt: now
    });

    return {
      threadId: thread._id,
      userMessageId: userMessage,
      assistantMessageId: assistantMessage,
      proposalIds
    };
  }
});
