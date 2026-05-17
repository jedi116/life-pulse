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
export const lifeAreaValidator = v.union(
  v.literal("body_fitness"),
  v.literal("learn_grow"),
  v.literal("faith_spiritual"),
  v.literal("money_finances"),
  v.literal("mental_wellness"),
  v.literal("career_work"),
  v.literal("relationships"),
  v.literal("custom")
);
export const goalTypeValidator = v.union(v.literal("target"), v.literal("consistency"), v.literal("journey"));
export const goalStatusValidator = v.union(
  v.literal("active"),
  v.literal("achieved"),
  v.literal("paused"),
  v.literal("abandoned")
);
export const coachKindValidator = v.union(
  v.literal("daily_pulse"),
  v.literal("weekly_retro"),
  v.literal("goal_intervention"),
  v.literal("coach_reply"),
  v.literal("plan_draft")
);
export const coachSourceValidator = v.union(v.literal("deterministic"), v.literal("llm_augmented"));
export const coachRunStatusValidator = v.union(v.literal("succeeded"), v.literal("failed"), v.literal("skipped"));
export const coachActionTypeValidator = v.union(
  v.literal("open_quick_log"),
  v.literal("open_log"),
  v.literal("open_module"),
  v.literal("open_goal"),
  v.literal("open_coach"),
  v.literal("review_proposal")
);
export const coachFocusPriorityValidator = v.union(v.literal("high"), v.literal("medium"), v.literal("steady"));
export const coachInsightToneValidator = v.union(
  v.literal("attention"),
  v.literal("steady"),
  v.literal("celebration")
);
export const coachThreadKindValidator = v.union(v.literal("primary"), v.literal("onboarding"), v.literal("replan"));
export const coachThreadStatusValidator = v.union(v.literal("active"), v.literal("archived"));
export const coachMessageRoleValidator = v.union(v.literal("user"), v.literal("assistant"), v.literal("system"));
export const coachProposalTypeValidator = v.union(
  v.literal("create_goal"),
  v.literal("update_goal"),
  v.literal("reorder_goals"),
  v.literal("upsert_module"),
  v.literal("update_module_reminders"),
  v.literal("transition_goal")
);
export const coachProposalStatusValidator = v.union(
  v.literal("pending"),
  v.literal("approved"),
  v.literal("rejected"),
  v.literal("applied"),
  v.literal("failed")
);
export const coachPlanDraftOriginValidator = v.union(v.literal("onboarding"), v.literal("replan"));
export const coachPlanDraftStatusValidator = v.union(v.literal("draft"), v.literal("accepted"), v.literal("discarded"));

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

export const goalDraftValidator = v.object({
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
  status: v.optional(goalStatusValidator),
  moduleId: v.optional(v.string()),
  context: v.optional(v.string()),
  commitmentLevel: v.optional(v.string())
});

export const coachActionValidator = v.object({
  type: coachActionTypeValidator,
  moduleId: v.optional(v.string()),
  goalId: v.optional(v.string()),
  proposalId: v.optional(v.string())
});

export const coachFocusItemValidator = v.object({
  id: v.string(),
  moduleId: v.string(),
  moduleName: v.string(),
  moduleIcon: v.string(),
  priority: coachFocusPriorityValidator,
  title: v.string(),
  reason: v.string(),
  progressLabel: v.string(),
  actionLabel: v.string(),
  action: coachActionValidator
});

export const coachWeeklyInsightValidator = v.object({
  title: v.string(),
  summary: v.string(),
  tone: coachInsightToneValidator
});

export const weeklyRetroGoalSummaryValidator = v.object({
  goalId: v.optional(v.string()),
  title: v.string(),
  progressLabel: v.string(),
  summary: v.string(),
  tone: coachInsightToneValidator
});

export const weeklyRetroValidator = v.object({
  headline: v.string(),
  summary: v.string(),
  goalSummaries: v.array(weeklyRetroGoalSummaryValidator),
  nextFocusTitle: v.string(),
  nextFocusSummary: v.string(),
  tone: coachInsightToneValidator
});

export const onboardingAreaResponseValidator = v.object({
  lifeArea: lifeAreaValidator,
  icon: v.string(),
  label: v.string(),
  summary: v.string(),
  focusKey: v.string(),
  focusLabel: v.string(),
  detailKey: v.optional(v.string()),
  detailLabel: v.optional(v.string()),
  timelineKey: v.optional(v.string()),
  timelineLabel: v.optional(v.string()),
  commitmentKey: v.optional(v.string()),
  commitmentLabel: v.optional(v.string()),
  customText: v.optional(v.string())
});

export const onboardingProfileValidator = v.object({
  name: v.string(),
  wakeTime: v.string(),
  bedTime: v.string(),
  faithBackground: v.optional(v.string())
});

export const onboardingPlanSeedValidator = v.object({
  selectedAreas: v.array(onboardingAreaResponseValidator),
  priorityOrder: v.array(lifeAreaValidator),
  profile: onboardingProfileValidator
});

export const coachModulePlanValidator = v.object({
  lifeArea: lifeAreaValidator,
  goalTitle: v.string(),
  weight: v.float64(),
  moduleDraft: moduleDraftValidator,
  goalDraft: goalDraftValidator,
  reminderSummary: v.array(v.string())
});

export const coachPlanDraftValidator = v.object({
  id: v.string(),
  origin: coachPlanDraftOriginValidator,
  status: coachPlanDraftStatusValidator,
  title: v.string(),
  summary: v.string(),
  modules: v.array(coachModulePlanValidator),
  createdAt: v.string(),
  updatedAt: v.string(),
  acceptedAt: v.optional(v.string())
});

export const coachCreateGoalPayloadValidator = v.object({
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
  status: v.optional(goalStatusValidator),
  moduleId: v.optional(v.string()),
  context: v.optional(v.string()),
  commitmentLevel: v.optional(v.string()),
  moduleDraft: v.optional(moduleDraftValidator)
});

export const coachUpdateGoalPayloadValidator = v.object({
  goalId: v.string(),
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
  status: v.optional(goalStatusValidator),
  moduleId: v.optional(v.string()),
  context: v.optional(v.string()),
  commitmentLevel: v.optional(v.string())
});

export const coachReorderGoalsPayloadValidator = v.object({
  orderedGoalIds: v.array(v.string())
});

export const coachUpsertModulePayloadValidator = v.object({
  moduleId: v.optional(v.string()),
  draft: moduleDraftValidator
});

export const coachUpdateModuleRemindersPayloadValidator = v.object({
  moduleId: v.string(),
  reminders: v.array(reminderValidator)
});

export const coachTransitionGoalPayloadValidator = v.object({
  goalId: v.string(),
  nextStatus: goalStatusValidator,
  transitionMode: v.union(
    v.literal("maintain"),
    v.literal("next_goal"),
    v.literal("pause"),
    v.literal("reactivate"),
    v.literal("achieve")
  ),
  nextGoal: v.optional(goalDraftValidator)
});

export const coachProposalPayloadValidator = v.union(
  coachCreateGoalPayloadValidator,
  coachUpdateGoalPayloadValidator,
  coachReorderGoalsPayloadValidator,
  coachUpsertModulePayloadValidator,
  coachUpdateModuleRemindersPayloadValidator,
  coachTransitionGoalPayloadValidator
);
