import type { GoalStatus, GoalType, LifeArea, ModuleDraft, ReminderConfig } from "../types";

export type CoachActionType =
  | "open_quick_log"
  | "open_log"
  | "open_module"
  | "open_goal"
  | "open_coach"
  | "review_proposal";

export type CoachFocusPriority = "high" | "medium" | "steady";

export type CoachInsightTone = "attention" | "steady" | "celebration";

export type CoachSnapshotSource = "deterministic" | "llm_augmented";

export type CoachThreadKind = "primary" | "onboarding" | "replan";

export type CoachThreadStatus = "active" | "archived";

export type CoachMessageRole = "user" | "assistant" | "system";

export type CoachProposalType =
  | "create_goal"
  | "update_goal"
  | "reorder_goals"
  | "upsert_module"
  | "update_module_reminders"
  | "transition_goal";

export type CoachProposalStatus = "pending" | "approved" | "rejected" | "applied" | "failed";

export type CoachPlanDraftOrigin = "onboarding" | "replan";

export type CoachPlanDraftStatus = "draft" | "accepted" | "discarded";

export interface CoachAction {
  type: CoachActionType;
  moduleId?: string;
  goalId?: string;
  proposalId?: string;
}

export interface CoachFocusItem {
  id: string;
  moduleId: string;
  moduleName: string;
  moduleIcon: string;
  priority: CoachFocusPriority;
  title: string;
  reason: string;
  progressLabel: string;
  actionLabel: string;
  action: CoachAction;
}

export interface CoachWeeklyInsight {
  title: string;
  summary: string;
  tone: CoachInsightTone;
}

export interface CoachSnapshot {
  date?: string;
  source?: CoachSnapshotSource;
  headline: string;
  summary: string;
  focusItems: CoachFocusItem[];
  weeklyInsight: CoachWeeklyInsight;
}

export interface WeeklyRetroGoalSummary {
  goalId?: string;
  title: string;
  progressLabel: string;
  summary: string;
  tone: CoachInsightTone;
}

export interface WeeklyRetroOutput {
  date?: string;
  source?: CoachSnapshotSource;
  headline: string;
  summary: string;
  goalSummaries: WeeklyRetroGoalSummary[];
  nextFocusTitle: string;
  nextFocusSummary: string;
  tone: CoachInsightTone;
}

export interface CoachThreadRecord {
  id: string;
  kind: CoachThreadKind;
  title: string;
  status: CoachThreadStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CoachThreadMessage {
  id: string;
  threadId: string;
  role: CoachMessageRole;
  body: string;
  proposalIds: string[];
  createdAt: string;
}

export interface CoachGoalDraft {
  title: string;
  lifeArea: LifeArea;
  icon: string;
  type: GoalType;
  targetMetric?: string;
  targetValue?: number;
  startingValue?: number;
  consistencyMetric?: string;
  consistencyTarget?: number;
  deadline?: string;
  priority: number;
  status?: GoalStatus;
  moduleId?: string;
  context?: string;
  commitmentLevel?: string;
}

export interface CoachModulePlan {
  lifeArea: LifeArea;
  goalTitle: string;
  weight: number;
  moduleDraft: ModuleDraft;
  goalDraft: CoachGoalDraft;
  reminderSummary: string[];
}

export interface OnboardingAreaResponse {
  lifeArea: LifeArea;
  icon: string;
  label: string;
  summary: string;
  focusKey: string;
  focusLabel: string;
  detailKey?: string;
  detailLabel?: string;
  timelineKey?: string;
  timelineLabel?: string;
  commitmentKey?: string;
  commitmentLabel?: string;
  customText?: string;
}

export interface OnboardingProfile {
  name: string;
  wakeTime: string;
  bedTime: string;
  faithBackground?: string;
}

export interface OnboardingPlanSeed {
  selectedAreas: OnboardingAreaResponse[];
  priorityOrder: LifeArea[];
  profile: OnboardingProfile;
}

export interface CoachPlanDraft {
  id: string;
  origin: CoachPlanDraftOrigin;
  status: CoachPlanDraftStatus;
  title: string;
  summary: string;
  modules: CoachModulePlan[];
  createdAt: string;
  updatedAt: string;
  acceptedAt?: string;
}

export interface CoachMemorySnapshot {
  userId?: string;
  activePriorities: string[];
  acceptedProposalTitles: string[];
  recentInterventionTitles: string[];
  latestPlanSummary?: string;
  tonePreference?: string;
  updatedAt: string;
}

export interface CreateGoalProposalPayload extends CoachGoalDraft {
  moduleDraft?: ModuleDraft;
}

export interface UpdateGoalProposalPayload extends CoachGoalDraft {
  goalId: string;
}

export interface ReorderGoalsProposalPayload {
  orderedGoalIds: string[];
}

export interface UpsertModuleProposalPayload {
  moduleId?: string;
  draft: ModuleDraft;
}

export interface UpdateModuleRemindersProposalPayload {
  moduleId: string;
  reminders: ReminderConfig[];
}

export interface TransitionGoalProposalPayload {
  goalId: string;
  nextStatus: GoalStatus;
  transitionMode: "maintain" | "next_goal" | "pause" | "reactivate" | "achieve";
  nextGoal?: CoachGoalDraft;
}

export type CoachProposalPayload =
  | CreateGoalProposalPayload
  | UpdateGoalProposalPayload
  | ReorderGoalsProposalPayload
  | UpsertModuleProposalPayload
  | UpdateModuleRemindersProposalPayload
  | TransitionGoalProposalPayload;

export interface CoachProposal {
  id: string;
  threadId: string;
  type: CoachProposalType;
  status: CoachProposalStatus;
  title: string;
  summary: string;
  payload: CoachProposalPayload;
  createdAt: string;
  updatedAt: string;
  appliedAt?: string;
  rejectedAt?: string;
  errorMessage?: string;
}

export const emptyCoachSnapshot: CoachSnapshot = {
  headline: "Your coach is waiting for signal",
  summary: "Log a little today and the app will start giving you sharper guidance.",
  focusItems: [],
  weeklyInsight: {
    title: "Nothing to read yet",
    summary: "Once you have active modules and a bit of history, your weekly retro will show up here.",
    tone: "steady"
  }
};

export const emptyWeeklyRetro: WeeklyRetroOutput = {
  headline: "No weekly retro yet",
  summary: "Give the app a little signal this week and your coach will turn it into a clearer reflection.",
  goalSummaries: [],
  nextFocusTitle: "Start by logging",
  nextFocusSummary: "A few honest entries are enough to generate useful guidance.",
  tone: "steady"
};
