import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

import { ensureUserCoachState } from "./helpers/coachState";
import { getCurrentIdentity, getCurrentUserRecord } from "./helpers/currentUser";
import { resolveUserDefaults } from "./helpers/modules";
import { onboardingPlanSeedValidator, partialUserSettingsValidator } from "./helpers/validators";

function resolveName(name: string | undefined, fallbackEmail: string | undefined) {
  return name?.trim() || fallbackEmail?.split("@")[0] || "LifePulse User";
}

export const getCurrent = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      return null;
    }

    return ctx.db
      .query("users")
      .withIndex("by_clerk_id", (query) => query.eq("clerkId", identity.subject))
      .unique();
  }
});

export const ensureCurrent = mutation({
  args: {
    name: v.optional(v.string()),
    email: v.optional(v.string()),
    timezone: v.optional(v.string()),
    planSeed: v.optional(onboardingPlanSeedValidator)
  },
  handler: async (ctx, args) => {
    const identity = await getCurrentIdentity(ctx);
    const existing = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (query) => query.eq("clerkId", identity.subject))
      .unique();

    const email = args.email?.trim().toLowerCase() || identity.email?.toLowerCase() || "";
    const timezone = args.timezone?.trim() || existing?.timezone || "UTC";
    const name = resolveName(args.name ?? identity.name ?? existing?.name, email);

    if (existing) {
      await ctx.db.patch(existing._id, {
        name,
        email,
        timezone
      });

      await ensureUserCoachState(ctx, existing._id, args.planSeed ?? null);
      return ctx.db.get(existing._id);
    }

    const userId = await ctx.db.insert("users", {
      clerkId: identity.subject,
      name,
      email,
      timezone,
      createdAt: new Date().toISOString(),
      settings: resolveUserDefaults()
    });

    await ensureUserCoachState(ctx, userId, args.planSeed ?? null);
    return ctx.db.get(userId);
  }
});

export const updateProfile = mutation({
  args: {
    name: v.optional(v.string()),
    timezone: v.optional(v.string())
  },
  handler: async (ctx, args) => {
    const { user } = await getCurrentUserRecord(ctx);

    await ctx.db.patch(user._id, {
      name: args.name?.trim() || user.name,
      timezone: args.timezone?.trim() || user.timezone
    });

    return ctx.db.get(user._id);
  }
});

export const updateSettings = mutation({
  args: {
    settings: partialUserSettingsValidator
  },
  handler: async (ctx, args) => {
    const { user } = await getCurrentUserRecord(ctx);

    await ctx.db.patch(user._id, {
      settings: {
        ...user.settings,
        ...args.settings
      }
    });

    return ctx.db.get(user._id);
  }
});
