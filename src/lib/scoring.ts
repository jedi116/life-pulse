import { addDays, eachDayOfInterval } from "date-fns";

import { getTodayKey, getWeekDates, getWeekStart, toDateKey, fromDateKey } from "./dateUtils";
import type {
  AppUser,
  Cadence,
  DashboardSnapshot,
  EntryRecord,
  EntryValue,
  FieldTrendPoint,
  FieldValue,
  GoalBreakdown,
  ModuleConfig,
  ModuleField,
  ModuleGoal,
  ScoreRecord,
  StreakRecord,
  TrendPoint
} from "../types";

function normalizeText(value: FieldValue) {
  return typeof value === "string" ? value.trim() : "";
}

export function timeToMinutes(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

export function getEntryValue(entry: EntryRecord | undefined, fieldId: string) {
  return entry?.values.find((item) => item.fieldId === fieldId)?.value;
}

export function isTruthyValue(value: FieldValue) {
  if (typeof value === "boolean") {
    return value;
  }

  if (typeof value === "number") {
    return value > 0;
  }

  if (typeof value === "string") {
    return value.trim().length > 0;
  }

  if (Array.isArray(value)) {
    return value.length > 0;
  }

  return false;
}

export function isFieldFilled(field: ModuleField, value: FieldValue) {
  if (value === undefined || value === null) {
    return false;
  }

  switch (field.type) {
    case "text":
    case "select":
    case "time_of_day":
    case "photo":
      return normalizeText(value).length > 0;
    case "checklist":
    case "multi_select":
      return Array.isArray(value) && value.length > 0;
    default:
      return true;
  }
}

function numericValueForGoal(field: ModuleField, value: FieldValue) {
  if (value === undefined || value === null) {
    return 0;
  }

  if (typeof value === "number") {
    return value;
  }

  if (typeof value === "boolean") {
    return value ? 1 : 0;
  }

  if (typeof value === "string") {
    if (field.type === "time_of_day") {
      return timeToMinutes(value);
    }

    return Number(value) || 0;
  }

  if (Array.isArray(value)) {
    return value.length;
  }

  return 0;
}

export function computeGoalPercentage(goal: ModuleGoal, actual: number) {
  switch (goal.operator) {
    case "truthy":
      return actual ? 100 : 0;
    case "gte":
      if (actual >= goal.target || goal.target === 0) {
        return 100;
      }
      return Math.max(0, (actual / goal.target) * 100);
    case "lte":
      if (actual <= goal.target) {
        return 100;
      }

      return Math.max(0, 100 - ((actual - goal.target) / Math.max(goal.target, 1)) * 100);
    case "eq": {
      if (actual === goal.target) {
        return 100;
      }

      const tolerance = Math.max(goal.target * 0.1, 1);
      const difference = Math.abs(actual - goal.target);
      if (difference <= tolerance) {
        return 100;
      }
      return Math.max(0, 100 - (difference / Math.max(goal.target, 1)) * 100);
    }
    case "between": {
      const max = goal.targetMax ?? goal.target;
      if (actual >= goal.target && actual <= max) {
        return 100;
      }
      if (actual < goal.target) {
        return Math.max(0, (actual / Math.max(goal.target, 1)) * 100);
      }
      return Math.max(0, 100 - ((actual - max) / Math.max(max, 1)) * 100);
    }
    default:
      return 0;
  }
}

export function evaluateGoal(module: ModuleConfig, goal: ModuleGoal, entry: EntryRecord | undefined): GoalBreakdown {
  const field = module.fields.find((item) => item.id === goal.fieldId);
  const value = field ? getEntryValue(entry, goal.fieldId) : undefined;
  const hasLoggedValue = field ? isFieldFilled(field, value) : false;
  const actual = field && hasLoggedValue ? numericValueForGoal(field, value) : 0;
  const percentage = hasLoggedValue ? computeGoalPercentage(goal, actual) : 0;

  return {
    goalId: goal.id,
    fieldId: goal.fieldId,
    goalMet: percentage >= 100,
    percentage,
    actual,
    target: goal.target,
    label: goal.label ?? field?.label ?? goal.fieldId
  };
}

export function computeScoreForPeriod(module: ModuleConfig, entries: EntryRecord[], dateKey: string, cadence: Cadence, weekStartDay: 0 | 1): ScoreRecord {
  const targetGoals = module.goals.filter((goal) => goal.cadence === cadence);

  if (cadence === "weekly") {
    const weekDates = getWeekDates(dateKey, weekStartDay);
    const breakdown = targetGoals.map((goal) => {
      const points = weekDates.map((weekDate) => {
        const entry = entries.find((item) => item.moduleId === module.id && item.date === weekDate);
        return evaluateGoal(module, goal, entry).percentage;
      });
      const average = points.reduce((sum, value) => sum + value, 0) / Math.max(points.length, 1);

      return {
        goalId: goal.id,
        fieldId: goal.fieldId,
        goalMet: average >= 100,
        percentage: average,
        actual: average,
        target: goal.target,
        label: goal.label ?? goal.fieldId
      };
    });

    const score = breakdown.length > 0 ? breakdown.reduce((sum, item) => sum + item.percentage, 0) / breakdown.length : 100;
    const goalsMetCount = breakdown.filter((item) => item.percentage >= 100).length;
    const goalsPartialCount = breakdown.filter((item) => item.percentage > 0 && item.percentage < 100).length;

    return {
      id: `${module.id}_${cadence}_${dateKey}`,
      userId: module.userId,
      moduleId: module.id,
      date: getWeekStart(dateKey, weekStartDay),
      period: "weekly",
      score,
      goalsMetCount,
      goalsPartialCount,
      goalsTotalCount: breakdown.length,
      breakdown
    };
  }

  const entry = entries.find((item) => item.moduleId === module.id && item.date === dateKey);
  const breakdown = targetGoals.map((goal) => evaluateGoal(module, goal, entry));
  const score = breakdown.length > 0 ? breakdown.reduce((sum, item) => sum + item.percentage, 0) / breakdown.length : 100;
  const goalsMetCount = breakdown.filter((item) => item.percentage >= 100).length;
  const goalsPartialCount = breakdown.filter((item) => item.percentage > 0 && item.percentage < 100).length;

  return {
    id: `${module.id}_${cadence}_${dateKey}`,
    userId: module.userId,
    moduleId: module.id,
    date: dateKey,
    period: "daily",
    score,
    goalsMetCount,
    goalsPartialCount,
    goalsTotalCount: breakdown.length,
    breakdown
  };
}

export function computeLifeScore(modulesWithScore: Array<{ score: number; weight: number }>) {
  const active = modulesWithScore.filter((item) => item.weight > 0);
  if (active.length === 0) {
    return 0;
  }

  const weighted = active.reduce((sum, item) => sum + item.score * item.weight, 0);
  const totalWeight = active.reduce((sum, item) => sum + item.weight, 0);
  return weighted / totalWeight;
}

export function computeStreak(
  module: ModuleConfig,
  entries: EntryRecord[],
  threshold: number,
  weekStartDay: 0 | 1,
  todayKey = getTodayKey()
): StreakRecord {
  const relevantEntries = entries
    .filter((entry) => entry.moduleId === module.id)
    .sort((left, right) => (left.date > right.date ? 1 : -1));

  let currentStreak = 0;
  let longestStreak = 0;
  let rollingStreak = 0;
  let lastActiveDate = "";
  let previousDate = "";

  relevantEntries.forEach((entry) => {
    const score = computeScoreForPeriod(module, entries, entry.date, "daily", weekStartDay).score;
    const qualifies = score >= threshold;

    if (!qualifies) {
      rollingStreak = 0;
      previousDate = entry.date;
      return;
    }

    if (previousDate) {
      const expected = toDateKey(addDays(fromDateKey(previousDate), 1));
      if (entry.date !== expected) {
        rollingStreak = 0;
      }
    }

    rollingStreak += 1;
    previousDate = entry.date;
    lastActiveDate = entry.date;
    longestStreak = Math.max(longestStreak, rollingStreak);
  });

  if (lastActiveDate) {
    const recentWindow = eachDayOfInterval({
      start: fromDateKey(lastActiveDate),
      end: fromDateKey(todayKey)
    }).map(toDateKey);
    if (recentWindow.length <= 2) {
      currentStreak = relevantEntries
        .slice()
        .reverse()
        .reduce((count, entry, index, array) => {
          const score = computeScoreForPeriod(module, entries, entry.date, "daily", weekStartDay).score;
          if (score < threshold) {
            return count;
          }

          if (count === 0) {
            return 1;
          }

          const previous = array[index - 1];
          if (!previous) {
            return count + 1;
          }

          const expected = toDateKey(addDays(fromDateKey(entry.date), 1));
          return previous.date === expected ? count + 1 : count;
        }, 0);
    }
  }

  return {
    userId: module.userId,
    moduleId: module.id,
    currentStreak,
    longestStreak,
    lastActiveDate,
    streakThreshold: threshold
  };
}

export function getDashboardSnapshot(user: AppUser, modules: ModuleConfig[], entries: EntryRecord[], cadence: Cadence, dateKey = getTodayKey()): DashboardSnapshot {
  const activeModules = modules.filter((module) => module.isActive).sort((left, right) => left.sortOrder - right.sortOrder);
  const dateForPeriod = cadence === "weekly" ? getWeekStart(dateKey, user.settings.weekStartDay) : dateKey;
  const moduleCards = activeModules.map((module) => {
    const scoreRecord = computeScoreForPeriod(module, entries, dateKey, cadence, user.settings.weekStartDay);
    const entry = entries.find((item) => item.moduleId === module.id && item.date === dateKey);
    const streak = computeStreak(module, entries, user.settings.streakThreshold, user.settings.weekStartDay, dateKey);
    const requiredRemaining = module.fields.filter((field) => field.required && !isFieldFilled(field, getEntryValue(entry, field.id))).length;

    return {
      module,
      entry,
      score: scoreRecord.score,
      goalsMetCount: scoreRecord.goalsMetCount,
      goalsTotalCount: scoreRecord.goalsTotalCount,
      goalBreakdown: scoreRecord.breakdown ?? [],
      streak,
      requiredRemaining,
      quickLogFields: module.fields.filter((field) => field.type === "boolean").slice(0, 2)
    };
  });

  const lifeScore = computeLifeScore(moduleCards.map((item) => ({ score: item.score, weight: item.module.weight })));
  const yesterday = toDateKey(addDays(fromDateKey(dateKey), -1));
  const previousLifeScore = computeLifeScore(
    activeModules.map((module) => ({
      score: computeScoreForPeriod(module, entries, yesterday, cadence, user.settings.weekStartDay).score,
      weight: module.weight
    }))
  );

  return {
    lifeScore,
    trend: lifeScore - previousLifeScore,
    modules: moduleCards,
    incompleteModules: moduleCards.filter((item) => item.requiredRemaining > 0).map((item) => item.module)
  };
}

export function getModuleTrend(module: ModuleConfig, entries: EntryRecord[], weekStartDay: 0 | 1, cadence: Cadence, startDate: string, endDate: string): TrendPoint[] {
  const dates = eachDayOfInterval({
    start: fromDateKey(startDate),
    end: fromDateKey(endDate)
  }).map(toDateKey);

  return dates.map((date) => ({
    date,
    value: computeScoreForPeriod(module, entries, date, cadence, weekStartDay).score
  }));
}

export function getLifeScoreTrend(user: AppUser, modules: ModuleConfig[], entries: EntryRecord[], cadence: Cadence, startDate: string, endDate: string): TrendPoint[] {
  const dates = eachDayOfInterval({
    start: fromDateKey(startDate),
    end: fromDateKey(endDate)
  }).map(toDateKey);
  const activeModules = modules.filter((module) => module.isActive);

  return dates.map((date) => ({
    date,
    value: computeLifeScore(
      activeModules.map((module) => ({
        score: computeScoreForPeriod(module, entries, date, cadence, user.settings.weekStartDay).score,
        weight: module.weight
      }))
    )
  }));
}

export function getFieldTrend(module: ModuleConfig, fieldId: string, entries: EntryRecord[], startDate: string, endDate: string): FieldTrendPoint[] {
  const field = module.fields.find((item) => item.id === fieldId);
  if (!field) {
    return [];
  }

  const dates = eachDayOfInterval({
    start: fromDateKey(startDate),
    end: fromDateKey(endDate)
  }).map(toDateKey);

  return dates.map((date) => {
    const entry = entries.find((item) => item.moduleId === module.id && item.date === date);
    const raw = getEntryValue(entry, fieldId);

    return {
      date,
      value: numericValueForGoal(field, raw),
      raw
    };
  });
}

export function getRecentEntriesForModule(moduleId: string, entries: EntryRecord[], days = 7) {
  const today = fromDateKey(getTodayKey());
  const start = addDays(today, -(days - 1));

  return eachDayOfInterval({ start, end: today })
    .map(toDateKey)
    .reverse()
    .map((date) => entries.find((entry) => entry.moduleId === moduleId && entry.date === date))
    .filter(Boolean) as EntryRecord[];
}

export function computeCompletion(module: ModuleConfig, values: EntryValue[]) {
  const requiredFields = module.fields.filter((field) => field.required);
  return requiredFields.every((field) => isFieldFilled(field, values.find((item) => item.fieldId === field.id)?.value));
}
