import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

import {
  cadenceValidator,
  moduleFieldValidator,
  moduleGoalValidator,
  reminderValidator,
  themeModeValidator,
  themeStyleValidator,
  userSettingsValidator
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
  }).index("by_user", ["userId"])
});
