import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";

import { buildPlanDraft } from "../../src/coaching/goalPlanning";
import type { CoachPlanDraft, OnboardingPlanSeed } from "../../src/coaching/contracts";
import type { LifeArea } from "../../src/types";
import { insertModuleFromDefinition, seedDefaultModules } from "./modules";
import { insertGoalFromDraft } from "./goalRecords";

async function ensurePrimaryThread(ctx: MutationCtx, userId: Id<"users">) {
  const existing = await ctx.db
    .query("coachThreads")
    .withIndex("by_user_kind_and_status", (query) =>
      query.eq("userId", userId).eq("kind", "primary").eq("status", "active")
    )
    .unique();

  if (existing) {
    return existing;
  }

  const now = new Date().toISOString();
  const threadId = await ctx.db.insert("coachThreads", {
    userId,
    kind: "primary",
    title: "Coach",
    status: "active",
    createdAt: now,
    updatedAt: now
  });

  const thread = await ctx.db.get(threadId);
  if (!thread) {
    throw new Error("Failed to create coach thread.");
  }

  return thread;
}

export async function ensureCoachMemory(ctx: MutationCtx, userId: Id<"users">, latestPlanSummary?: string) {
  const existing = await ctx.db
    .query("coachMemory")
    .withIndex("by_user", (query) => query.eq("userId", userId))
    .unique();
  const now = new Date().toISOString();

  if (existing) {
    await ctx.db.patch(existing._id, {
      latestPlanSummary: latestPlanSummary ?? existing.latestPlanSummary,
      updatedAt: now
    });
    return ctx.db.get(existing._id);
  }

  const memoryId = await ctx.db.insert("coachMemory", {
    userId,
    activePriorities: [],
    acceptedProposalTitles: [],
    recentInterventionTitles: [],
    latestPlanSummary,
    tonePreference: undefined,
    updatedAt: now
  });

  return ctx.db.get(memoryId);
}

export async function ensureCoachScaffolding(ctx: MutationCtx, userId: Id<"users">) {
  await ensurePrimaryThread(ctx, userId);
  await ensureCoachMemory(ctx, userId);
}

export async function storeAcceptedPlanDraft(
  ctx: MutationCtx,
  userId: Id<"users">,
  plan: CoachPlanDraft
) {
  const now = new Date().toISOString();

  return ctx.db.insert("coachPlanDrafts", {
    userId,
    origin: plan.origin,
    status: "accepted",
    title: plan.title,
    summary: plan.summary,
    plan: {
      ...plan,
      status: "accepted",
      updatedAt: now,
      acceptedAt: now
    },
    createdAt: plan.createdAt,
    updatedAt: now,
    acceptedAt: now
  });
}

export async function applyPlanDraftToUser(
  ctx: MutationCtx,
  userId: Id<"users">,
  plan: CoachPlanDraft
) {
  const thread = await ensurePrimaryThread(ctx, userId);
  await ensureCoachMemory(ctx, userId, plan.summary);

  const insertedModules = [];
  for (const [index, planModule] of plan.modules.entries()) {
    const moduleId = await insertModuleFromDefinition(
      ctx,
      userId,
      {
        ...planModule.moduleDraft,
        weight: planModule.weight
      },
      index + 1,
      index < 3
    );

    insertedModules.push(moduleId);
    await insertGoalFromDraft(ctx, userId, planModule.goalDraft, moduleId);
  }

  const now = new Date().toISOString();
  await ctx.db.insert("coachMessages", {
    userId,
    threadId: thread._id,
    role: "assistant",
    body: `I turned your goals into ${plan.modules.length} focused lanes. Start with ${plan.modules[0]?.goalTitle ?? "your first goal"} and keep the first week simple.`,
    proposalIds: [],
    createdAt: now
  });

  await storeAcceptedPlanDraft(ctx, userId, plan);
  return insertedModules;
}

function deriveDefaultGoalsFromModules(moduleNames: Array<{ name: string; icon: string; moduleId: Id<"modules"> }>) {
  return moduleNames.map((module, index) => ({
    title: module.name,
    lifeArea: (
      module.name.toLowerCase().includes("spiritual") ? "faith_spiritual"
        : module.name.toLowerCase().includes("knowledge") ? "learn_grow"
          : "body_fitness"
    ) as LifeArea,
    icon: module.icon,
    type: "journey" as const,
    priority: index + 1,
    moduleId: module.moduleId,
    context: `Derived from your existing ${module.name} module.`
  }));
}

export async function ensureUserCoachState(ctx: MutationCtx, userId: Id<"users">, planSeed?: OnboardingPlanSeed | null) {
  await ensureCoachScaffolding(ctx, userId);

  const existingGoals = await ctx.db
    .query("goals")
    .withIndex("by_user", (query) => query.eq("userId", userId))
    .take(1);

  if (existingGoals.length > 0) {
    return;
  }

  if (planSeed) {
    const plan = buildPlanDraft(planSeed, "onboarding");
    await applyPlanDraftToUser(ctx, userId, plan);
    return;
  }

  let modules = await ctx.db
    .query("modules")
    .withIndex("by_user", (query) => query.eq("userId", userId))
    .collect();

  if (modules.length === 0) {
    await seedDefaultModules(ctx, userId);
    modules = await ctx.db
      .query("modules")
      .withIndex("by_user", (query) => query.eq("userId", userId))
      .collect();
  }

  const derivedGoals = deriveDefaultGoalsFromModules(
    modules
      .sort((left, right) => left.sortOrder - right.sortOrder)
      .slice(0, 3)
      .map((module) => ({
        name: module.name,
        icon: module.icon,
        moduleId: module._id
      }))
  );

  for (const goal of derivedGoals) {
    await insertGoalFromDraft(ctx, userId, goal, goal.moduleId);
  }
}
