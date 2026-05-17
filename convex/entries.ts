import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

import { getCurrentUserRecord } from "./helpers/currentUser";
import { refreshGoalProgressForModule } from "./helpers/goalProgress";
import { computeModuleCompletion, mergeEntryValues } from "./helpers/modules";
import { entryValueValidator } from "./helpers/validators";

export const listForCurrentUser = query({
  args: {},
  handler: async (ctx) => {
    const { user } = await getCurrentUserRecord(ctx);
    const entries = await ctx.db
      .query("entries")
      .withIndex("by_user_date", (query) => query.eq("userId", user._id))
      .collect();

    return entries.sort((left, right) => (left.date > right.date ? -1 : 1));
  }
});

export const upsertEntry = mutation({
  args: {
    moduleId: v.id("modules"),
    date: v.string(),
    values: v.array(entryValueValidator)
  },
  handler: async (ctx, args) => {
    const { user } = await getCurrentUserRecord(ctx);
    const module = await ctx.db.get(args.moduleId);

    if (!module || module.userId !== user._id) {
      throw new Error("Module not found.");
    }

    const existing = await ctx.db
      .query("entries")
      .withIndex("by_user_module_date", (query) =>
        query.eq("userId", user._id).eq("moduleId", module._id).eq("date", args.date)
      )
      .unique();

    const mergedValues = mergeEntryValues(existing?.values ?? [], args.values);
    const isComplete = computeModuleCompletion(module, mergedValues);
    const now = new Date().toISOString();

    if (existing) {
      await ctx.db.patch(existing._id, {
        values: mergedValues,
        isComplete,
        completedAt: isComplete ? existing.completedAt ?? now : undefined,
        updatedAt: now
      });

      await refreshGoalProgressForModule(ctx, user._id, module._id, args.date);
      return ctx.db.get(existing._id);
    }

    const entryId = await ctx.db.insert("entries", {
      userId: user._id,
      moduleId: module._id,
      date: args.date,
      values: mergedValues,
      isComplete,
      completedAt: isComplete ? now : undefined,
      updatedAt: now
    });

    await refreshGoalProgressForModule(ctx, user._id, module._id, args.date);
    return ctx.db.get(entryId);
  }
});
