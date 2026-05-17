import { getDashboardSnapshot, getRecentEntriesForModule } from "../lib/scoring";
import type { AppUser, DashboardModuleData, EntryRecord, GoalBreakdown, ModuleConfig } from "../types";

export interface CoachModuleContext {
  daily: DashboardModuleData;
  weekly: DashboardModuleData;
  recentEntryCount: number;
  weakestGoal?: GoalBreakdown;
  strongestGoal?: GoalBreakdown;
  priorityScore: number;
}

export interface CoachContext {
  daily: ReturnType<typeof getDashboardSnapshot>;
  weekly: ReturnType<typeof getDashboardSnapshot>;
  modules: CoachModuleContext[];
}

function sortGoalBreakdown(breakdown: GoalBreakdown[]) {
  return [...breakdown].sort((left, right) => left.percentage - right.percentage);
}

function computePriorityScore(module: DashboardModuleData, weekly: DashboardModuleData, recentEntryCount: number) {
  const weakestGoal = sortGoalBreakdown(module.goalBreakdown)[0];
  const missingRequiredPenalty = module.requiredRemaining * 18;
  const scorePressure = Math.max(0, 100 - module.score);
  const weeklyPressure = Math.max(0, 90 - weekly.score) * 0.45;
  const noEntryTodayPenalty = module.entry ? 0 : 16;
  const lowHistoryPenalty = recentEntryCount <= 2 ? 8 : 0;
  const weakGoalPenalty = weakestGoal ? Math.max(0, 100 - weakestGoal.percentage) * 0.28 : 0;
  const streakRiskPenalty = module.streak.currentStreak > 0 && !module.entry ? 10 : 0;

  return module.module.weight * 7
    + missingRequiredPenalty
    + scorePressure
    + weeklyPressure
    + noEntryTodayPenalty
    + lowHistoryPenalty
    + weakGoalPenalty
    + streakRiskPenalty;
}

export function buildCoachContext(user: AppUser, modules: ModuleConfig[], entries: EntryRecord[], dateKey: string): CoachContext {
  const daily = getDashboardSnapshot(user, modules, entries, "daily", dateKey);
  const weekly = getDashboardSnapshot(user, modules, entries, "weekly", dateKey);

  const weeklyByModule = new Map(weekly.modules.map((item) => [item.module.id, item]));

  const moduleContexts: CoachModuleContext[] = [];

  daily.modules.forEach((moduleData) => {
    const weeklyData = weeklyByModule.get(moduleData.module.id);
    if (!weeklyData) {
      return;
    }

    const recentEntries = getRecentEntriesForModule(moduleData.module.id, entries, 7);
    const sortedBreakdown = sortGoalBreakdown(moduleData.goalBreakdown);

    moduleContexts.push({
      daily: moduleData,
      weekly: weeklyData,
      recentEntryCount: recentEntries.length,
      weakestGoal: sortedBreakdown[0],
      strongestGoal: sortedBreakdown[sortedBreakdown.length - 1],
      priorityScore: computePriorityScore(moduleData, weeklyData, recentEntries.length)
    });
  });

  moduleContexts.sort((left, right) => right.priorityScore - left.priorityScore);

  return {
    daily,
    weekly,
    modules: moduleContexts
  };
}
