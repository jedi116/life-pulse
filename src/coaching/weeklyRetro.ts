import type { AppUser, EntryRecord, GoalRecord, ModuleConfig } from "../types";
import { buildCoachContext } from "./contextBuilder";
import { emptyWeeklyRetro, type WeeklyRetroGoalSummary, type WeeklyRetroOutput } from "./contracts";

function resolveTone(progressPercent: number) {
  if (progressPercent >= 85) {
    return "celebration" as const;
  }

  if (progressPercent >= 65) {
    return "steady" as const;
  }

  return "attention" as const;
}

export function buildWeeklyRetro(
  user: AppUser | null,
  modules: ModuleConfig[],
  entries: EntryRecord[],
  goals: GoalRecord[],
  dateKey: string
): WeeklyRetroOutput {
  if (!user || modules.length === 0) {
    return emptyWeeklyRetro;
  }

  const coachContext = buildCoachContext(user, modules, entries, dateKey);
  const activeGoals = goals
    .filter((goal) => goal.status === "active")
    .sort((left, right) => left.priority - right.priority);

  const goalSummaries: WeeklyRetroGoalSummary[] =
    activeGoals.length > 0
      ? activeGoals.slice(0, 3).map((goal) => ({
          goalId: goal.id,
          title: goal.title,
          progressLabel:
            goal.progressPercent > 0
              ? `${Math.round(goal.progressPercent)}% aligned`
              : "Waiting for more signal",
          summary:
            goal.progressPercent >= 85
              ? "You are protecting this goal well. Keep the rhythm boring and repeatable."
              : goal.progressPercent >= 65
                ? "There is real momentum here, but a little more consistency would tighten it up."
                : "This goal is slipping enough that it deserves a simpler, sharper focus next week.",
          tone: resolveTone(goal.progressPercent)
        }))
      : coachContext.modules.slice(0, 3).map((moduleContext) => ({
          title: moduleContext.daily.module.name,
          progressLabel: `${Math.round(moduleContext.weekly.score)}% weekly alignment`,
          summary:
            moduleContext.weekly.score >= 85
              ? "This lane is carrying momentum for the rest of the week."
              : moduleContext.weekly.score >= 65
                ? "This lane is moving, but it still needs steadier follow-through."
                : "This lane needs a reset before drift becomes the new normal.",
          tone: resolveTone(moduleContext.weekly.score)
        }));

  if (goalSummaries.length === 0) {
    return emptyWeeklyRetro;
  }

  const attentionGoal = goalSummaries.find((goal) => goal.tone === "attention");
  const celebrationGoal = goalSummaries.find((goal) => goal.tone === "celebration");
  const headline = attentionGoal
    ? `Weekly retro: ${attentionGoal.title} needs a reset`
    : celebrationGoal
      ? "Weekly retro: momentum is building"
      : "Weekly retro: the week is mixed";
  const summary = attentionGoal
    ? `${attentionGoal.title} is the cleanest place to tighten up next. Keep the next step small enough that you will actually repeat it.`
    : celebrationGoal
      ? `${celebrationGoal.title} is giving you real traction. Protect that rhythm and let it pull weaker lanes upward.`
      : "You have signal, but it is not fully stable yet. Protect one strong lane and simplify one shaky lane next.";
  const nextFocus = attentionGoal ?? goalSummaries[0];

  return {
    date: dateKey,
    source: "deterministic",
    headline,
    summary,
    goalSummaries,
    nextFocusTitle: `Next focus: ${nextFocus.title}`,
    nextFocusSummary:
      nextFocus.tone === "attention"
        ? "Reduce friction and protect the minimum repeatable action here first."
        : "Keep this lane visible and use it as your anchor for the rest of the week.",
    tone: attentionGoal ? "attention" : celebrationGoal ? "celebration" : "steady"
  };
}
