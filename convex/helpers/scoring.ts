import type { ModuleGoal } from "../../src/types";

export function computeGoalPercentage(goal: ModuleGoal, actual: number) {
  switch (goal.operator) {
    case "truthy":
      return actual ? 100 : 0;
    case "gte":
      return actual >= goal.target ? 100 : Math.max(0, (actual / Math.max(goal.target, 1)) * 100);
    case "lte":
      return actual <= goal.target ? 100 : Math.max(0, 100 - ((actual - goal.target) / Math.max(goal.target, 1)) * 100);
    case "eq":
      return actual === goal.target ? 100 : Math.max(0, 100 - (Math.abs(actual - goal.target) / Math.max(goal.target, 1)) * 100);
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

