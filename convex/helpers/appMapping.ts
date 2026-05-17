import type { Doc } from "../_generated/dataModel";

import { normalizeUserSettings } from "../../src/lib/userSettings";
import type { AppUser, EntryRecord, GoalMilestoneRecord, GoalRecord, ModuleConfig } from "../../src/types";

export function mapUserDoc(user: Doc<"users">): AppUser {
  return {
    id: String(user._id),
    clerkId: user.clerkId,
    name: user.name,
    email: user.email,
    timezone: user.timezone,
    createdAt: user.createdAt,
    settings: normalizeUserSettings({
      ...user.settings,
      weekStartDay: user.settings.weekStartDay === 0 ? 0 : 1
    })
  };
}

export function mapModuleDoc(module: Doc<"modules">): ModuleConfig {
  return {
    id: String(module._id),
    userId: String(module.userId),
    name: module.name,
    description: module.description,
    icon: module.icon,
    color: module.color,
    weight: module.weight,
    fields: module.fields,
    goals: module.goals,
    reminders: module.reminders,
    isActive: module.isActive,
    isBuiltIn: module.isBuiltIn,
    sortOrder: module.sortOrder,
    createdAt: module.createdAt,
    updatedAt: module.updatedAt
  };
}

export function mapEntryDoc(entry: Doc<"entries">): EntryRecord {
  return {
    id: String(entry._id),
    userId: String(entry.userId),
    moduleId: String(entry.moduleId),
    date: entry.date,
    values: entry.values,
    isComplete: entry.isComplete,
    completedAt: entry.completedAt,
    updatedAt: entry.updatedAt,
    lockedAt: entry.lockedAt
  };
}

export function mapGoalDoc(goal: Doc<"goals">): GoalRecord {
  return {
    id: String(goal._id),
    userId: String(goal.userId),
    title: goal.title,
    lifeArea: goal.lifeArea,
    icon: goal.icon,
    type: goal.type,
    targetMetric: goal.targetMetric,
    targetValue: goal.targetValue,
    startingValue: goal.startingValue,
    consistencyMetric: goal.consistencyMetric,
    consistencyTarget: goal.consistencyTarget,
    deadline: goal.deadline,
    priority: goal.priority,
    status: goal.status,
    moduleId: goal.moduleId ? String(goal.moduleId) : undefined,
    context: goal.context,
    commitmentLevel: goal.commitmentLevel,
    progressPercent: goal.progressPercent,
    createdAt: goal.createdAt,
    achievedAt: goal.achievedAt,
    updatedAt: goal.updatedAt
  };
}

export function mapGoalMilestoneDoc(milestone: Doc<"goalMilestones">): GoalMilestoneRecord {
  return {
    id: String(milestone._id),
    goalId: String(milestone.goalId),
    userId: String(milestone.userId),
    title: milestone.title,
    targetValue: milestone.targetValue,
    achieved: milestone.achieved,
    achievedAt: milestone.achievedAt,
    sortOrder: milestone.sortOrder
  };
}
