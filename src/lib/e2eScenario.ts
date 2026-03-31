import { subDays } from "date-fns";

import { createModuleFromDefinition, createUser } from "./appFactories";
import { toDateKey } from "./dateUtils";
import { prebuiltModules } from "../data/prebuiltModules";
import type { EntryRecord, EntryValue, ModuleDefinition, PersistedAppState } from "../types";

export const QA_MODULE_DEFINITION: ModuleDefinition = {
  name: "QA Coverage",
  icon: "🧪",
  color: "#14B8A6",
  weight: 6,
  description: "A deterministic module used by the web e2e suite to exercise every field renderer.",
  fields: [
    { id: "qa_number", label: "QA Number", type: "number", unit: "pts", required: true, sortOrder: 1 },
    { id: "qa_duration", label: "QA Duration", type: "duration", unit: "min", required: false, sortOrder: 2 },
    { id: "qa_boolean", label: "QA Boolean", type: "boolean", required: false, sortOrder: 3 },
    { id: "qa_rating", label: "QA Rating", type: "rating", ratingMax: 5, required: false, sortOrder: 4 },
    { id: "qa_text", label: "QA Notes", type: "text", placeholder: "Add QA notes", required: false, sortOrder: 5 },
    { id: "qa_counter", label: "QA Counter", type: "counter", unit: "items", required: false, sortOrder: 6 },
    {
      id: "qa_checklist",
      label: "QA Checklist",
      type: "checklist",
      options: ["Alpha", "Beta", "Gamma"],
      required: false,
      sortOrder: 7
    },
    {
      id: "qa_select",
      label: "QA Select",
      type: "select",
      options: ["Red", "Blue", "Green"],
      required: false,
      sortOrder: 8
    },
    {
      id: "qa_multi_select",
      label: "QA Multi Select",
      type: "multi_select",
      options: ["One", "Two", "Three"],
      required: false,
      sortOrder: 9
    },
    { id: "qa_time_of_day", label: "QA Wake Time", type: "time_of_day", required: false, sortOrder: 10 },
    { id: "qa_photo", label: "QA Photo", type: "photo", required: false, sortOrder: 11 },
    { id: "qa_percentage", label: "QA Percentage", type: "percentage", required: false, sortOrder: 12 }
  ],
  goals: [
    { id: "goal_qa_number", fieldId: "qa_number", cadence: "daily", operator: "gte", target: 7, label: "Hit 7 points" },
    { id: "goal_qa_duration", fieldId: "qa_duration", cadence: "daily", operator: "gte", target: 45, label: "Spend 45 minutes" },
    { id: "goal_qa_boolean", fieldId: "qa_boolean", cadence: "daily", operator: "truthy", target: 1, label: "Complete QA check" }
  ],
  reminders: [
    {
      id: "reminder_qa_daily",
      time: "09:00",
      days: [],
      message: "Run the QA pass before calling it done.",
      enabled: true
    }
  ]
};

export const QA_PHOTO_URI =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9lEiYAAAAASUVORK5CYII=";

function makeEntry(moduleId: string, userId: string, date: string, values: EntryValue[]): EntryRecord {
  return {
    id: `entry_${moduleId}_${date}`,
    userId,
    moduleId,
    date,
    values,
    isComplete: true,
    completedAt: `${date}T21:00:00.000Z`,
    updatedAt: `${date}T21:00:00.000Z`
  };
}

function buildBuiltInEntries(userId: string, modules: PersistedAppState["modules"], today: Date) {
  const entries: EntryRecord[] = [];

  for (let offset = 0; offset < 7; offset += 1) {
    const dateKey = toDateKey(subDays(today, offset));

    const fitness = modules.find((module) => module.name === "Fitness & Body");
    if (fitness) {
      entries.push(
        makeEntry(fitness.id, userId, dateKey, [
          { fieldId: "workout_completed", value: offset % 2 === 0 },
          { fieldId: "workout_duration", value: 30 + offset * 5 },
          { fieldId: "daily_steps", value: 7000 + offset * 600 },
          { fieldId: "calorie_intake", value: 2200 - offset * 30 },
          { fieldId: "protein_intake", value: 120 + offset * 4 },
          { fieldId: "water_intake", value: 6 + (offset % 3) }
        ])
      );
    }

    const learning = modules.find((module) => module.name === "Knowledge & Skills");
    if (learning) {
      entries.push(
        makeEntry(learning.id, userId, dateKey, [
          { fieldId: "study_time", value: 45 + offset * 10 },
          { fieldId: "topic_area", value: offset % 2 === 0 ? "React" : "System Design" },
          { fieldId: "specific_topics", value: offset % 2 === 0 ? ["React", "TypeScript"] : ["Distributed Systems", "Databases"] },
          { fieldId: "what_learned", value: `Learning note ${offset + 1}` },
          { fieldId: "resource", value: `Course module ${offset + 1}` },
          { fieldId: "confidence_level", value: Math.min(5, 3 + (offset % 3)) },
          { fieldId: "problems_solved", value: 1 + offset }
        ])
      );
    }

    const spiritual = modules.find((module) => module.name === "Spiritual Life");
    if (spiritual) {
      entries.push(
        makeEntry(spiritual.id, userId, dateKey, [
          { fieldId: "prayed", value: true },
          { fieldId: "prayer_duration", value: 10 + offset * 3 },
          { fieldId: "prayer_quality", value: Math.min(5, 3 + (offset % 2)) },
          { fieldId: "bible_reading", value: offset !== 2 },
          { fieldId: "reflection", value: `Reflection ${offset + 1}` },
          { fieldId: "church_attendance", value: offset === 6 },
          { fieldId: "prayer_types", value: ["Praise", "Thanksgiving"] },
          { fieldId: "gratitude", value: `Grateful for day ${offset + 1}` },
          { fieldId: "wake_up_time", value: `0${6 + (offset % 2)}:3${offset % 5}` }
        ])
      );
    }
  }

  return entries;
}

function buildQaEntries(userId: string, moduleId: string, today: Date) {
  const entries: EntryRecord[] = [];

  for (let offset = 0; offset < 7; offset += 1) {
    const dateKey = toDateKey(subDays(today, offset));

    entries.push(
      makeEntry(moduleId, userId, dateKey, [
        { fieldId: "qa_number", value: 5 + offset },
        { fieldId: "qa_duration", value: 25 + offset * 5 },
        { fieldId: "qa_boolean", value: offset % 2 === 0 },
        { fieldId: "qa_rating", value: Math.min(5, 2 + offset) },
        { fieldId: "qa_text", value: `QA note ${offset + 1}` },
        { fieldId: "qa_counter", value: 1 + offset },
        { fieldId: "qa_checklist", value: ["Alpha", "Beta"].slice(0, 1 + (offset % 2)) },
        { fieldId: "qa_select", value: offset % 2 === 0 ? "Red" : "Blue" },
        { fieldId: "qa_multi_select", value: offset % 2 === 0 ? ["One", "Three"] : ["Two"] },
        { fieldId: "qa_time_of_day", value: `0${6 + (offset % 3)}:1${offset % 6}` },
        { fieldId: "qa_photo", value: QA_PHOTO_URI },
        { fieldId: "qa_percentage", value: Math.min(100, 35 + offset * 10) }
      ])
    );
  }

  return entries;
}

export function createE2EAuthenticatedState(): PersistedAppState {
  const user = createUser("QA User", "qa@lifepulse.app");
  const builtInModules = prebuiltModules.map((module, index) => createModuleFromDefinition(user.id, module, index + 1));
  const qaModule = createModuleFromDefinition(user.id, QA_MODULE_DEFINITION, builtInModules.length + 1, false);
  const modules = [...builtInModules, qaModule];
  const today = new Date();
  const entries = [...buildBuiltInEntries(user.id, modules, today), ...buildQaEntries(user.id, qaModule.id, today)];

  return {
    user,
    modules,
    entries,
    offlineQueue: []
  };
}

export function getE2EPhotoUri() {
  return QA_PHOTO_URI;
}
