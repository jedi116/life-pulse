import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

const fieldTypeValidator = v.union(
  v.literal("number"),
  v.literal("duration"),
  v.literal("boolean"),
  v.literal("rating"),
  v.literal("text"),
  v.literal("counter"),
  v.literal("checklist"),
  v.literal("select"),
  v.literal("multi_select"),
  v.literal("time_of_day"),
  v.literal("photo"),
  v.literal("percentage")
);

const goalOperatorValidator = v.union(
  v.literal("gte"),
  v.literal("lte"),
  v.literal("eq"),
  v.literal("truthy"),
  v.literal("between")
);

const cadenceValidator = v.union(v.literal("daily"), v.literal("weekly"));

export default defineSchema({
  users: defineTable({
    clerkId: v.string(),
    name: v.string(),
    email: v.string(),
    timezone: v.string(),
    createdAt: v.string(),
    settings: v.object({
      defaultView: cadenceValidator,
      weekStartDay: v.number(),
      notificationsEnabled: v.boolean(),
      theme: v.union(v.literal("light"), v.literal("dark"), v.literal("system")),
      strictMode: v.boolean()
    })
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
    fields: v.array(
      v.object({
        id: v.string(),
        label: v.string(),
        type: fieldTypeValidator,
        unit: v.optional(v.string()),
        options: v.optional(v.array(v.string())),
        ratingMax: v.optional(v.number()),
        placeholder: v.optional(v.string()),
        required: v.boolean(),
        sortOrder: v.number()
      })
    ),
    goals: v.array(
      v.object({
        id: v.string(),
        fieldId: v.string(),
        cadence: cadenceValidator,
        operator: goalOperatorValidator,
        target: v.float64(),
        targetMax: v.optional(v.float64()),
        label: v.optional(v.string())
      })
    ),
    reminders: v.array(
      v.object({
        id: v.string(),
        time: v.string(),
        days: v.array(v.number()),
        message: v.string(),
        enabled: v.boolean()
      })
    )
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
  }).index("by_user", ["userId"])
});

