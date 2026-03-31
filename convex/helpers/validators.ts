import { v } from "convex/values";

export const fieldTypeValidator = v.union(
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

export const goalOperatorValidator = v.union(
  v.literal("gte"),
  v.literal("lte"),
  v.literal("eq"),
  v.literal("truthy"),
  v.literal("between")
);

export const cadenceValidator = v.union(v.literal("daily"), v.literal("weekly"));
export const themeModeValidator = v.union(v.literal("system"), v.literal("light"), v.literal("dark"));
export const themeStyleValidator = v.union(v.literal("warm"), v.literal("neon"), v.literal("neon_always"));

export const userSettingsValidator = v.object({
  defaultView: cadenceValidator,
  weekStartDay: v.number(),
  notificationsEnabled: v.boolean(),
  themeMode: themeModeValidator,
  themeStyle: themeStyleValidator,
  nudgeStartHour: v.number(),
  strictMode: v.boolean(),
  streakThreshold: v.float64()
});

export const partialUserSettingsValidator = v.object({
  defaultView: v.optional(cadenceValidator),
  weekStartDay: v.optional(v.number()),
  notificationsEnabled: v.optional(v.boolean()),
  themeMode: v.optional(themeModeValidator),
  themeStyle: v.optional(themeStyleValidator),
  nudgeStartHour: v.optional(v.number()),
  strictMode: v.optional(v.boolean()),
  streakThreshold: v.optional(v.float64())
});

export const moduleFieldValidator = v.object({
  id: v.string(),
  label: v.string(),
  type: fieldTypeValidator,
  unit: v.optional(v.string()),
  options: v.optional(v.array(v.string())),
  ratingMax: v.optional(v.number()),
  placeholder: v.optional(v.string()),
  required: v.boolean(),
  sortOrder: v.number()
});

export const moduleGoalValidator = v.object({
  id: v.string(),
  fieldId: v.string(),
  cadence: cadenceValidator,
  operator: goalOperatorValidator,
  target: v.float64(),
  targetMax: v.optional(v.float64()),
  label: v.optional(v.string())
});

export const reminderValidator = v.object({
  id: v.string(),
  time: v.string(),
  days: v.array(v.number()),
  message: v.string(),
  enabled: v.boolean()
});

export const moduleDraftValidator = v.object({
  name: v.string(),
  icon: v.string(),
  color: v.string(),
  weight: v.float64(),
  description: v.optional(v.string()),
  fields: v.array(moduleFieldValidator),
  goals: v.array(moduleGoalValidator),
  reminders: v.array(reminderValidator)
});

export const entryValueValidator = v.object({
  fieldId: v.string(),
  value: v.any()
});
