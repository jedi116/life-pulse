import type { ImportFile } from "../../src/types";

export const copyModuleFixture: ImportFile = {
  lifepulse_version: "1.0",
  type: "module_config",
  exportedAt: "2026-03-28T14:00:00.000Z",
  module: {
    name: "Fitness & Body",
    icon: "💪",
    color: "#4CAF50",
    weight: 8,
    description: "Imported copy used by the e2e suite.",
    fields: [
      { id: "workout_completed", label: "Workout Completed", type: "boolean", required: false, sortOrder: 1 },
      { id: "daily_steps", label: "Daily Steps", type: "number", unit: "steps", required: true, sortOrder: 2 }
    ],
    goals: [
      { id: "copy_goal_steps", fieldId: "daily_steps", cadence: "daily", operator: "gte", target: 9000, label: "Hit 9k steps" }
    ],
    reminders: [
      { id: "copy_reminder", time: "08:00", days: [], message: "Imported reminder", enabled: true }
    ]
  }
};

export const replaceModuleFixture: ImportFile = {
  lifepulse_version: "1.0",
  type: "module_config",
  exportedAt: "2026-03-28T14:00:00.000Z",
  module: {
    name: "QA Coverage",
    icon: "🧪",
    color: "#0EA5E9",
    weight: 6,
    description: "Replacement QA module from import.",
    fields: [
      { id: "qa_number", label: "QA Number", type: "number", unit: "pts", required: true, sortOrder: 1 },
      { id: "qa_percentage", label: "QA Percentage", type: "percentage", required: false, sortOrder: 2 }
    ],
    goals: [
      { id: "replace_goal_number", fieldId: "qa_number", cadence: "daily", operator: "gte", target: 10, label: "Hit 10 points" }
    ],
    reminders: [
      { id: "replace_reminder", time: "10:00", days: [1, 3, 5], message: "Replacement reminder", enabled: true }
    ]
  }
};
