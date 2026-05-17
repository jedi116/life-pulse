import type { CoachFocusItem, CoachSnapshot } from "./contracts";
import { emptyCoachSnapshot } from "./contracts";
import { buildCoachContext, type CoachModuleContext } from "./contextBuilder";
import type { AppUser, EntryRecord, ModuleConfig } from "../types";

function pickPriority(context: CoachModuleContext): CoachFocusItem["priority"] {
  if (context.daily.requiredRemaining > 0 || context.daily.score < 45) {
    return "high";
  }

  if (context.daily.score < 75 || (context.weakestGoal?.percentage ?? 100) < 75) {
    return "medium";
  }

  return "steady";
}

function buildFocusItem(context: CoachModuleContext): CoachFocusItem {
  const { daily, weekly, weakestGoal } = context;
  const priority = pickPriority(context);
  const actionType = daily.quickLogFields.length > 0 ? "open_quick_log" : daily.requiredRemaining > 0 ? "open_log" : "open_module";
  const actionLabel = actionType === "open_quick_log" ? "Quick log" : actionType === "open_log" ? "Open log" : "Open module";

  if (daily.requiredRemaining > 0) {
    return {
      id: `focus_${daily.module.id}_required`,
      moduleId: daily.module.id,
      moduleName: daily.module.name,
      moduleIcon: daily.module.icon,
      priority,
      title: `Close today's ${daily.module.name} gaps`,
      reason:
        daily.requiredRemaining === 1
          ? "One required field is still open. Finish the basics before the day gets away from you."
          : `${daily.requiredRemaining} required fields are still open. Completing the basics will stabilize this area fast.`,
      progressLabel: `${daily.requiredRemaining} required left`,
      actionLabel,
      action: {
        type: actionType,
        moduleId: daily.module.id
      }
    };
  }

  if (weakestGoal && weakestGoal.percentage < 100) {
    return {
      id: `focus_${daily.module.id}_goal`,
      moduleId: daily.module.id,
      moduleName: daily.module.name,
      moduleIcon: daily.module.icon,
      priority,
      title: `Protect ${daily.module.name}`,
      reason: `${weakestGoal.label} is only ${Math.round(weakestGoal.percentage)}% of target today. A small push here has the biggest payoff.`,
      progressLabel: `${Math.round(weakestGoal.percentage)}% on ${weakestGoal.label}`,
      actionLabel,
      action: {
        type: actionType,
        moduleId: daily.module.id
      }
    };
  }

  return {
    id: `focus_${daily.module.id}_streak`,
    moduleId: daily.module.id,
    moduleName: daily.module.name,
    moduleIcon: daily.module.icon,
    priority,
    title: `Keep ${daily.module.name} easy`,
    reason:
      daily.streak.currentStreak > 0
        ? `You already have a ${daily.streak.currentStreak}-day streak here. Log early and keep momentum cheap.`
        : `This area is trending at ${Math.round(weekly.score)}% this week. One solid check-in keeps it moving the right way.`,
    progressLabel:
      daily.streak.currentStreak > 0
        ? `${daily.streak.currentStreak}-day streak`
        : `${Math.round(weekly.score)}% weekly alignment`,
    actionLabel,
    action: {
      type: actionType,
      moduleId: daily.module.id
    }
  };
}

export function buildCoachSnapshot(user: AppUser | null, modules: ModuleConfig[], entries: EntryRecord[], dateKey: string): CoachSnapshot {
  if (!user || modules.length === 0) {
    return emptyCoachSnapshot;
  }

  const context = buildCoachContext(user, modules, entries, dateKey);
  if (context.modules.length === 0) {
    return emptyCoachSnapshot;
  }

  const focusItems = context.modules.slice(0, 3).map(buildFocusItem);
  const topModule = context.modules[0];
  const bestWeekly = [...context.modules].sort((left, right) => right.weekly.score - left.weekly.score)[0];
  const weakestWeekly = [...context.modules].sort((left, right) => left.weekly.score - right.weekly.score)[0];
  const allCompleted = context.daily.incompleteModules.length === 0;

  const headline = allCompleted
    ? "Your coach likes today's setup"
    : `Focus on ${topModule.daily.module.name} first`;

  const summary = allCompleted
    ? "The basics are covered, so today's win is protecting the streaks and finishing strong before the evening rush."
    : `${topModule.daily.module.name} is the highest-leverage area right now because it carries real weight in your score and still has unfinished work.`;

  const weeklyInsight =
    weakestWeekly.weekly.score < 60
      ? {
          title: "Weekly retro: one lane needs a reset",
          summary: `${bestWeekly.daily.module.name} is carrying your momentum right now. ${weakestWeekly.daily.module.name} is lagging at ${Math.round(weakestWeekly.weekly.score)}% this week, so that is the cleanest place to tighten up next.`,
          tone: "attention" as const
        }
      : bestWeekly.weekly.score > 85 && weakestWeekly.weekly.score > 70
        ? {
            title: "Weekly retro: momentum is building",
            summary: `${bestWeekly.daily.module.name} is your strongest lane this week, and even your weakest area is still holding above ${Math.round(weakestWeekly.weekly.score)}%. Keep the rhythm simple and consistent.`,
            tone: "celebration" as const
          }
        : {
            title: "Weekly retro: momentum is mixed",
            summary: `${bestWeekly.daily.module.name} is moving well, while ${weakestWeekly.daily.module.name} still needs more consistency. Protect your strongest habit and use it to pull the weaker one up.`,
            tone: "steady" as const
          };

  return {
    headline,
    summary,
    focusItems,
    weeklyInsight
  };
}
