import { v } from "convex/values";

import { mutation, query } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { getCurrentUserRecord } from "./helpers/currentUser";
import { mapEntryDoc, mapGoalDoc, mapGoalMilestoneDoc, mapModuleDoc, mapUserDoc } from "./helpers/appMapping";
import { insertGoalFromDraft } from "./helpers/goalRecords";
import { calculateGoalProgress, refreshGoalProgressForGoal } from "./helpers/goalProgress";
import { goalDraftValidator, goalStatusValidator } from "./helpers/validators";
import { getTodayKey } from "../src/lib/dateUtils";

export const listForCurrentUser = query({
  args: {
    date: v.optional(v.string())
  },
  handler: async (ctx, args) => {
    const { user } = await getCurrentUserRecord(ctx);
    const [goalDocs, moduleDocs, entryDocs] = await Promise.all([
      ctx.db
        .query("goals")
        .withIndex("by_user_priority", (query) => query.eq("userId", user._id))
        .collect(),
      ctx.db
        .query("modules")
        .withIndex("by_user", (query) => query.eq("userId", user._id))
        .collect(),
      ctx.db
        .query("entries")
        .withIndex("by_user_date", (query) => query.eq("userId", user._id))
        .collect()
    ]);

    const appUser = mapUserDoc(user);
    const modules = moduleDocs.map(mapModuleDoc);
    const entries = entryDocs.map(mapEntryDoc);
    const date = args.date ?? getTodayKey();

    return goalDocs
      .sort((left, right) => left.priority - right.priority)
      .map((goal) => {
        const mappedGoal = mapGoalDoc(goal);
        const progress = calculateGoalProgress(mappedGoal, appUser, modules, entries, date);

        return {
          ...goal,
          progressPercent: progress.progressPercent,
          progressLabel: progress.progressLabel
        };
      });
  }
});

export const listMilestonesForGoal = query({
  args: {
    goalId: v.id("goals")
  },
  handler: async (ctx, args) => {
    const { user } = await getCurrentUserRecord(ctx);
    const goal = await ctx.db.get(args.goalId);

    if (!goal || goal.userId !== user._id) {
      throw new Error("Goal not found.");
    }

    const milestones = await ctx.db
      .query("goalMilestones")
      .withIndex("by_goal", (query) => query.eq("goalId", goal._id))
      .collect();

    return milestones.sort((left, right) => left.sortOrder - right.sortOrder).map(mapGoalMilestoneDoc);
  }
});

export const listAllMilestonesForCurrentUser = query({
  args: {},
  handler: async (ctx) => {
    const { user } = await getCurrentUserRecord(ctx);
    const milestones = await ctx.db
      .query("goalMilestones")
      .withIndex("by_user", (query) => query.eq("userId", user._id))
      .collect();

    return milestones.sort((left, right) => left.sortOrder - right.sortOrder).map(mapGoalMilestoneDoc);
  }
});

export const createGoal = mutation({
  args: {
    draft: goalDraftValidator
  },
  handler: async (ctx, args) => {
    const { user } = await getCurrentUserRecord(ctx);

    if (args.draft.moduleId) {
      const module = await ctx.db.get(args.draft.moduleId as Id<"modules">);
      if (!module || module.userId !== user._id) {
        throw new Error("Linked module not found.");
      }
    }

    return insertGoalFromDraft(
      ctx,
      user._id,
      args.draft,
      args.draft.moduleId ? (args.draft.moduleId as Id<"modules">) : undefined
    );
  }
});

export const updateGoal = mutation({
  args: {
    goalId: v.id("goals"),
    title: v.optional(v.string()),
    icon: v.optional(v.string()),
    targetMetric: v.optional(v.string()),
    targetValue: v.optional(v.float64()),
    startingValue: v.optional(v.float64()),
    consistencyMetric: v.optional(v.string()),
    consistencyTarget: v.optional(v.float64()),
    deadline: v.optional(v.string()),
    priority: v.optional(v.number()),
    status: v.optional(goalStatusValidator),
    moduleId: v.optional(v.id("modules")),
    clearModuleId: v.optional(v.boolean()),
    context: v.optional(v.string()),
    commitmentLevel: v.optional(v.string())
  },
  handler: async (ctx, args) => {
    const { user } = await getCurrentUserRecord(ctx);
    const goal = await ctx.db.get(args.goalId);

    if (!goal || goal.userId !== user._id) {
      throw new Error("Goal not found.");
    }

    if (args.moduleId) {
      const module = await ctx.db.get(args.moduleId);
      if (!module || module.userId !== user._id) {
        throw new Error("Linked module not found.");
      }
    }

    const nextStatus = args.status ?? goal.status;
    const achievedAt = nextStatus === "achieved" ? goal.achievedAt ?? new Date().toISOString() : undefined;

    await ctx.db.patch(goal._id, {
      title: args.title?.trim() || goal.title,
      icon: args.icon ?? goal.icon,
      targetMetric: args.targetMetric ?? goal.targetMetric,
      targetValue: args.targetValue ?? goal.targetValue,
      startingValue: args.startingValue ?? goal.startingValue,
      consistencyMetric: args.consistencyMetric ?? goal.consistencyMetric,
      consistencyTarget: args.consistencyTarget ?? goal.consistencyTarget,
      deadline: args.deadline ?? goal.deadline,
      priority: args.priority ?? goal.priority,
      status: nextStatus,
      moduleId: args.clearModuleId ? undefined : args.moduleId ?? goal.moduleId,
      context: args.context ?? goal.context,
      commitmentLevel: args.commitmentLevel ?? goal.commitmentLevel,
      achievedAt,
      updatedAt: new Date().toISOString()
    });

    const updatedGoal = await ctx.db.get(goal._id);
    if (!updatedGoal) {
      return null;
    }

    await refreshGoalProgressForGoal(ctx, updatedGoal);
    return ctx.db.get(goal._id);
  }
});

export const reorderGoals = mutation({
  args: {
    orderedIds: v.array(v.id("goals"))
  },
  handler: async (ctx, args) => {
    const { user } = await getCurrentUserRecord(ctx);

    for (const [index, goalId] of args.orderedIds.entries()) {
      const goal = await ctx.db.get(goalId);
      if (!goal || goal.userId !== user._id) {
        continue;
      }

      await ctx.db.patch(goal._id, {
        priority: index + 1,
        updatedAt: new Date().toISOString()
      });
    }

    return true;
  }
});
