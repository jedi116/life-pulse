import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { subWeeks } from "date-fns";

import { fromDateKey, getTodayKey, getWeekDates, toDateKey } from "../../src/lib/dateUtils";
import { computeScoreForPeriod, getEntryValue, isFieldFilled } from "../../src/lib/scoring";
import type { AppUser, EntryRecord, GoalRecord, ModuleConfig, ModuleField } from "../../src/types";
import { mapEntryDoc, mapGoalDoc, mapModuleDoc, mapUserDoc } from "./appMapping";

export interface GoalProgressSummary {
  progressPercent: number;
  progressLabel: string;
  currentValue?: number;
}

function clampPercent(value: number) {
  return Math.max(0, Math.min(100, value));
}

function numericMetricValue(field: ModuleField, value: EntryRecord["values"][number]["value"]) {
  if (value === undefined || value === null) {
    return null;
  }

  if (typeof value === "number") {
    return value;
  }

  if (typeof value === "boolean") {
    return value ? 1 : 0;
  }

  if (Array.isArray(value)) {
    return value.length;
  }

  if (typeof value === "string") {
    if (field.type === "time_of_day") {
      const [hours, minutes] = value.split(":").map(Number);
      return Number.isNaN(hours) || Number.isNaN(minutes) ? null : hours * 60 + minutes;
    }

    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

function findLinkedModule(goal: GoalRecord, modules: ModuleConfig[]) {
  if (!goal.moduleId) {
    return null;
  }

  return modules.find((module) => module.id === goal.moduleId) ?? null;
}

function findMetricField(module: ModuleConfig | null, metricId: string | undefined) {
  if (!module || !metricId) {
    return null;
  }

  return module.fields.find((field) => field.id === metricId) ?? null;
}

function getLatestMetricValue(
  module: ModuleConfig | null,
  field: ModuleField | null,
  entries: EntryRecord[]
) {
  if (!module || !field) {
    return null;
  }

  const candidateEntries = entries
    .filter((entry) => entry.moduleId === module.id)
    .sort((left, right) => (left.date < right.date ? 1 : -1));

  for (const entry of candidateEntries) {
    const rawValue = getEntryValue(entry, field.id);
    if (!isFieldFilled(field, rawValue)) {
      continue;
    }

    const numericValue = numericMetricValue(field, rawValue);
    if (numericValue !== null) {
      return numericValue;
    }
  }

  return null;
}

function getRollingWeeklyAverage(
  module: ModuleConfig | null,
  field: ModuleField | null,
  entries: EntryRecord[],
  weekStartDay: 0 | 1,
  dateKey: string
) {
  if (!module || !field) {
    return null;
  }

  const weekGroups = Array.from({ length: 4 }, (_, index) => {
    const anchorKey = toDateKey(subWeeks(fromDateKey(dateKey), index));
    return getWeekDates(anchorKey, weekStartDay);
  });

  const totals = weekGroups.map((weekDates) =>
    weekDates.reduce((sum, weekDate) => {
      const entry = entries.find((item) => item.moduleId === module.id && item.date === weekDate);
      if (!entry) {
        return sum;
      }

      const rawValue = getEntryValue(entry, field.id);
      if (!isFieldFilled(field, rawValue)) {
        return sum;
      }

      return sum + (numericMetricValue(field, rawValue) ?? 0);
    }, 0)
  );

  if (totals.length === 0) {
    return null;
  }

  return totals.reduce((sum, total) => sum + total, 0) / totals.length;
}

function formatMetricValue(value: number) {
  if (Number.isInteger(value)) {
    return String(value);
  }

  return value.toFixed(1);
}

export function calculateGoalProgress(
  goal: GoalRecord,
  user: AppUser,
  modules: ModuleConfig[],
  entries: EntryRecord[],
  dateKey = getTodayKey()
): GoalProgressSummary {
  const linkedModule = findLinkedModule(goal, modules);

  if (goal.type === "target") {
    const field = findMetricField(linkedModule, goal.targetMetric);
    const currentValue = getLatestMetricValue(linkedModule, field, entries);

    if (
      currentValue === null ||
      goal.startingValue === undefined ||
      goal.targetValue === undefined ||
      goal.startingValue === goal.targetValue
    ) {
      return {
        progressPercent: goal.progressPercent,
        progressLabel: currentValue === null ? "Waiting for starting signal" : `Current value ${formatMetricValue(currentValue)}`
      };
    }

    const totalDistance = Math.abs(goal.targetValue - goal.startingValue);
    const achievedDistance = Math.abs(currentValue - goal.startingValue);
    const progressPercent = clampPercent((achievedDistance / totalDistance) * 100);
    const remainingDistance = Math.abs(goal.targetValue - currentValue);

    return {
      progressPercent,
      progressLabel: remainingDistance === 0
        ? "Goal reached"
        : `${formatMetricValue(remainingDistance)} to go`,
      currentValue
    };
  }

  if (goal.type === "consistency") {
    const field = findMetricField(linkedModule, goal.consistencyMetric);
    const rollingAverage = getRollingWeeklyAverage(linkedModule, field, entries, user.settings.weekStartDay, dateKey);

    if (rollingAverage === null || goal.consistencyTarget === undefined || goal.consistencyTarget <= 0) {
      return {
        progressPercent: goal.progressPercent,
        progressLabel: "Waiting for consistency signal"
      };
    }

    const progressPercent = clampPercent((rollingAverage / goal.consistencyTarget) * 100);

    return {
      progressPercent,
      progressLabel: `${formatMetricValue(rollingAverage)}/${formatMetricValue(goal.consistencyTarget)} per week`,
      currentValue: rollingAverage
    };
  }

  if (!linkedModule) {
    return {
      progressPercent: goal.progressPercent,
      progressLabel: "Attach a module to track this goal"
    };
  }

  const weeklyScore = computeScoreForPeriod(linkedModule, entries, dateKey, "weekly", user.settings.weekStartDay).score;

  return {
    progressPercent: clampPercent(weeklyScore),
    progressLabel:
      weeklyScore >= 85
        ? "Strong momentum"
        : weeklyScore >= 65
          ? "Growing steadily"
          : "Needs attention",
    currentValue: weeklyScore
  };
}

async function loadUserProgressContext(ctx: MutationCtx, userId: Id<"users">) {
  const [userDoc, moduleDocs, entryDocs] = await Promise.all([
    ctx.db.get(userId),
    ctx.db
      .query("modules")
      .withIndex("by_user", (query) => query.eq("userId", userId))
      .collect(),
    ctx.db
      .query("entries")
      .withIndex("by_user_date", (query) => query.eq("userId", userId))
      .collect()
  ]);

  if (!userDoc) {
    return null;
  }

  return {
    user: mapUserDoc(userDoc),
    modules: moduleDocs.map(mapModuleDoc),
    entries: entryDocs.map(mapEntryDoc)
  };
}

export async function refreshGoalProgressForGoal(ctx: MutationCtx, goal: Doc<"goals">, dateKey = getTodayKey()) {
  const progressContext = await loadUserProgressContext(ctx, goal.userId);
  if (!progressContext) {
    return null;
  }

  const progress = calculateGoalProgress(
    mapGoalDoc(goal),
    progressContext.user,
    progressContext.modules,
    progressContext.entries,
    dateKey
  );

  await ctx.db.patch(goal._id, {
    progressPercent: progress.progressPercent,
    updatedAt: new Date().toISOString()
  });

  return progress;
}

export async function refreshGoalProgressForModule(
  ctx: MutationCtx,
  userId: Id<"users">,
  moduleId: Id<"modules">,
  dateKey = getTodayKey()
) {
  const goals = await ctx.db
    .query("goals")
    .withIndex("by_user", (query) => query.eq("userId", userId))
    .collect();

  const linkedGoals = goals.filter((goal) => goal.moduleId === moduleId && goal.status !== "abandoned");
  for (const goal of linkedGoals) {
    await refreshGoalProgressForGoal(ctx, goal, dateKey);
  }
}
