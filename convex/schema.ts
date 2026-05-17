import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

import {
  cadenceValidator,
  coachFocusItemValidator,
  coachKindValidator,
  coachMessageRoleValidator,
  coachPlanDraftOriginValidator,
  coachPlanDraftStatusValidator,
  coachPlanDraftValidator,
  coachProposalPayloadValidator,
  coachProposalStatusValidator,
  coachProposalTypeValidator,
  coachRunStatusValidator,
  coachSourceValidator,
  coachThreadKindValidator,
  coachThreadStatusValidator,
  coachWeeklyInsightValidator,
  goalStatusValidator,
  goalTypeValidator,
  lifeAreaValidator,
  moduleFieldValidator,
  moduleGoalValidator,
  reminderValidator,
  themeModeValidator,
  themeStyleValidator,
  userSettingsValidator,
  weeklyRetroValidator
} from "./helpers/validators";

export default defineSchema({
  users: defineTable({
    clerkId: v.string(),
    name: v.string(),
    email: v.string(),
    timezone: v.string(),
    createdAt: v.string(),
    settings: userSettingsValidator
  }).index("by_clerk_id", ["clerkId"]),

  modules: defineTable({
    userId: v.id("users"),
    name: v.string(),
    description: v.optional(v.string()),
    icon: v.string(),
    color: v.string(),
    weight: v.float64(),
    isActive: v.boolean(),
    isBuiltIn: v.boolean(),
    sortOrder: v.number(),
    createdAt: v.string(),
    updatedAt: v.string(),
    fields: v.array(moduleFieldValidator),
    goals: v.array(moduleGoalValidator),
    reminders: v.array(reminderValidator)
  })
    .index("by_user", ["userId"])
    .index("by_user_active", ["userId", "isActive"]),

  entries: defineTable({
    userId: v.id("users"),
    moduleId: v.id("modules"),
    date: v.string(),
    values: v.array(
      v.object({
        fieldId: v.string(),
        value: v.any()
      })
    ),
    isComplete: v.boolean(),
    completedAt: v.optional(v.string()),
    updatedAt: v.string(),
    lockedAt: v.optional(v.string())
  })
    .index("by_user_date", ["userId", "date"])
    .index("by_module_date", ["moduleId", "date"])
    .index("by_user_module_date", ["userId", "moduleId", "date"]),

  scores: defineTable({
    userId: v.id("users"),
    moduleId: v.optional(v.id("modules")),
    date: v.string(),
    period: cadenceValidator,
    score: v.float64(),
    goalsMetCount: v.number(),
    goalsPartialCount: v.number(),
    goalsTotalCount: v.number(),
    breakdown: v.optional(
      v.array(
        v.object({
          goalId: v.string(),
          fieldId: v.string(),
          goalMet: v.boolean(),
          percentage: v.float64(),
          actual: v.float64(),
          target: v.float64()
        })
      )
    )
  })
    .index("by_user_period_date", ["userId", "period", "date"])
    .index("by_user_module_period", ["userId", "moduleId", "period"])
    .index("by_user_module_date", ["userId", "moduleId", "date"]),

  streaks: defineTable({
    userId: v.id("users"),
    moduleId: v.id("modules"),
    currentStreak: v.number(),
    longestStreak: v.number(),
    lastActiveDate: v.string(),
    streakThreshold: v.float64()
  })
    .index("by_user", ["userId"])
    .index("by_user_module", ["userId", "moduleId"]),

  syncLog: defineTable({
    userId: v.id("users"),
    entryId: v.id("entries"),
    deviceTimestamp: v.string(),
    serverTimestamp: v.string(),
    source: v.union(v.literal("online"), v.literal("offline_sync"))
  }).index("by_user", ["userId"]),

  goals: defineTable({
    userId: v.id("users"),
    title: v.string(),
    lifeArea: lifeAreaValidator,
    icon: v.string(),
    type: goalTypeValidator,
    targetMetric: v.optional(v.string()),
    targetValue: v.optional(v.float64()),
    startingValue: v.optional(v.float64()),
    consistencyMetric: v.optional(v.string()),
    consistencyTarget: v.optional(v.float64()),
    deadline: v.optional(v.string()),
    priority: v.number(),
    status: goalStatusValidator,
    moduleId: v.optional(v.id("modules")),
    context: v.optional(v.string()),
    commitmentLevel: v.optional(v.string()),
    progressPercent: v.float64(),
    createdAt: v.string(),
    achievedAt: v.optional(v.string()),
    updatedAt: v.string()
  })
    .index("by_user", ["userId"])
    .index("by_user_status", ["userId", "status"])
    .index("by_user_priority", ["userId", "priority"]),

  goalMilestones: defineTable({
    goalId: v.id("goals"),
    userId: v.id("users"),
    title: v.string(),
    targetValue: v.float64(),
    achieved: v.boolean(),
    achievedAt: v.optional(v.string()),
    sortOrder: v.number()
  })
    .index("by_goal", ["goalId"])
    .index("by_user", ["userId"]),

  coachSnapshots: defineTable({
    userId: v.id("users"),
    kind: coachKindValidator,
    date: v.string(),
    source: coachSourceValidator,
    headline: v.string(),
    summary: v.string(),
    focusItems: v.array(coachFocusItemValidator),
    weeklyInsight: coachWeeklyInsightValidator,
    weeklyRetro: v.optional(weeklyRetroValidator),
    contextVersion: v.string(),
    model: v.optional(v.string()),
    inputHash: v.optional(v.string()),
    generatedAt: v.string()
  })
    .index("by_user_kind_date", ["userId", "kind", "date"])
    .index("by_user_kind", ["userId", "kind"]),

  coachRuns: defineTable({
    userId: v.id("users"),
    kind: coachKindValidator,
    date: v.string(),
    status: coachRunStatusValidator,
    source: coachSourceValidator,
    contextVersion: v.string(),
    model: v.optional(v.string()),
    inputHash: v.optional(v.string()),
    requestId: v.optional(v.string()),
    promptVersion: v.string(),
    latencyMs: v.optional(v.float64()),
    tokensInput: v.optional(v.float64()),
    tokensOutput: v.optional(v.float64()),
    errorMessage: v.optional(v.string()),
    snapshotId: v.optional(v.id("coachSnapshots")),
    startedAt: v.string(),
    completedAt: v.string()
  })
    .index("by_user_kind_date", ["userId", "kind", "date"])
    .index("by_user", ["userId"]),

  coachThreads: defineTable({
    userId: v.id("users"),
    kind: coachThreadKindValidator,
    title: v.string(),
    status: coachThreadStatusValidator,
    createdAt: v.string(),
    updatedAt: v.string()
  })
    .index("by_user", ["userId"])
    .index("by_user_kind_and_status", ["userId", "kind", "status"]),

  coachMessages: defineTable({
    userId: v.id("users"),
    threadId: v.id("coachThreads"),
    role: coachMessageRoleValidator,
    body: v.string(),
    proposalIds: v.array(v.id("coachProposals")),
    createdAt: v.string()
  })
    .index("by_thread", ["threadId"])
    .index("by_user", ["userId"]),

  coachProposals: defineTable({
    userId: v.id("users"),
    threadId: v.id("coachThreads"),
    type: coachProposalTypeValidator,
    status: coachProposalStatusValidator,
    title: v.string(),
    summary: v.string(),
    payload: coachProposalPayloadValidator,
    errorMessage: v.optional(v.string()),
    createdAt: v.string(),
    updatedAt: v.string(),
    appliedAt: v.optional(v.string()),
    rejectedAt: v.optional(v.string())
  })
    .index("by_thread", ["threadId"])
    .index("by_user_status", ["userId", "status"]),

  coachMemory: defineTable({
    userId: v.id("users"),
    activePriorities: v.array(v.string()),
    acceptedProposalTitles: v.array(v.string()),
    recentInterventionTitles: v.array(v.string()),
    latestPlanSummary: v.optional(v.string()),
    tonePreference: v.optional(v.string()),
    updatedAt: v.string()
  }).index("by_user", ["userId"]),

  coachPlanDrafts: defineTable({
    userId: v.id("users"),
    origin: coachPlanDraftOriginValidator,
    status: coachPlanDraftStatusValidator,
    title: v.string(),
    summary: v.string(),
    plan: coachPlanDraftValidator,
    createdAt: v.string(),
    updatedAt: v.string(),
    acceptedAt: v.optional(v.string())
  })
    .index("by_user", ["userId"])
    .index("by_user_status", ["userId", "status"])
});
