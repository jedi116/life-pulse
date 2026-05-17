import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";

import type { CoachGoalDraft } from "../../src/coaching/contracts";
import { refreshGoalProgressForGoal } from "./goalProgress";

export function buildGoalMilestones(goal: {
  title: string;
  type: "target" | "consistency" | "journey";
  startingValue?: number;
  targetValue?: number;
}) {
  if (
    goal.type === "target" &&
    goal.startingValue !== undefined &&
    goal.targetValue !== undefined &&
    goal.startingValue !== goal.targetValue
  ) {
    const delta = goal.targetValue - goal.startingValue;

    return [
      {
        title: "25% there",
        targetValue: goal.startingValue + delta * 0.25,
        sortOrder: 1
      },
      {
        title: "Halfway there",
        targetValue: goal.startingValue + delta * 0.5,
        sortOrder: 2
      },
      {
        title: "Home stretch",
        targetValue: goal.startingValue + delta * 0.75,
        sortOrder: 3
      },
      {
        title: `Goal reached: ${goal.title}`,
        targetValue: goal.targetValue,
        sortOrder: 4
      }
    ];
  }

  if (goal.type === "consistency") {
    return [
      {
        title: "First full week on target",
        targetValue: 1,
        sortOrder: 1
      },
      {
        title: "4 weeks in a row",
        targetValue: 4,
        sortOrder: 2
      },
      {
        title: "12 consistent weeks",
        targetValue: 12,
        sortOrder: 3
      },
      {
        title: "26-week identity shift",
        targetValue: 26,
        sortOrder: 4
      }
    ];
  }

  return [
    {
      title: "30-day check-in",
      targetValue: 30,
      sortOrder: 1
    },
    {
      title: "90-day check-in",
      targetValue: 90,
      sortOrder: 2
    },
    {
      title: "180-day check-in",
      targetValue: 180,
      sortOrder: 3
    }
  ];
}

export async function insertGoalFromDraft(
  ctx: MutationCtx,
  userId: Id<"users">,
  draft: CoachGoalDraft,
  moduleId?: Id<"modules">
) {
  const now = new Date().toISOString();
  const goalId = await ctx.db.insert("goals", {
    userId,
    title: draft.title.trim(),
    lifeArea: draft.lifeArea,
    icon: draft.icon,
    type: draft.type,
    targetMetric: draft.targetMetric,
    targetValue: draft.targetValue,
    startingValue: draft.startingValue,
    consistencyMetric: draft.consistencyMetric,
    consistencyTarget: draft.consistencyTarget,
    deadline: draft.deadline,
    priority: draft.priority,
    status: draft.status ?? "active",
    moduleId,
    context: draft.context,
    commitmentLevel: draft.commitmentLevel,
    progressPercent: 0,
    createdAt: now,
    updatedAt: now
  });

  const milestones = buildGoalMilestones(draft);
  await Promise.all(
    milestones.map((milestone) =>
      ctx.db.insert("goalMilestones", {
        goalId,
        userId,
        title: milestone.title,
        targetValue: milestone.targetValue,
        achieved: false,
        sortOrder: milestone.sortOrder
      })
    )
  );

  const inserted = await ctx.db.get(goalId);
  if (!inserted) {
    return null;
  }

  await refreshGoalProgressForGoal(ctx, inserted);
  return inserted;
}
