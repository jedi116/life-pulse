import type { QueryCtx, MutationCtx } from "../_generated/server";

type Ctx = QueryCtx | MutationCtx;

export async function getCurrentIdentity(ctx: Ctx) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) {
    throw new Error("Unauthorized");
  }

  return identity;
}

export async function getCurrentUserRecord(ctx: Ctx) {
  const identity = await getCurrentIdentity(ctx);
  const user = await ctx.db
    .query("users")
    .withIndex("by_clerk_id", (query) => query.eq("clerkId", identity.subject))
    .unique();

  if (!user) {
    throw new Error("LifePulse user not found for the current session.");
  }

  return { identity, user };
}
