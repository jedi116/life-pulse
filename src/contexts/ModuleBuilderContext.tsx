import React, { createContext, useCallback, useContext, useMemo, useState } from "react";

import type { ModuleDraft, ModuleField, ModuleGoal, ReminderConfig } from "../types";
import { MODULE_COLOR_PALETTE } from "../lib/constants";
import { useAppContext } from "./AppContext";

interface ModuleBuilderContextValue {
  draft: ModuleDraft;
  editingModuleId?: string;
  startCreate: () => void;
  startEdit: (moduleId: string) => void;
  updateDraft: (updates: Partial<ModuleDraft>) => void;
  addOrUpdateField: (field: ModuleField) => void;
  removeField: (fieldId: string) => void;
  addOrUpdateGoal: (goal: ModuleGoal) => void;
  removeGoal: (goalId: string) => void;
  addOrUpdateReminder: (reminder: ReminderConfig) => void;
  removeReminder: (reminderId: string) => void;
  saveDraft: () => Promise<void>;
}

function createBlankDraft(): ModuleDraft {
  return {
    name: "",
    icon: "✨",
    color: MODULE_COLOR_PALETTE[0],
    weight: 5,
    description: "",
    fields: [],
    goals: [],
    reminders: []
  };
}

function sortByOrder<T extends { sortOrder?: number }>(items: T[]) {
  return items.slice().sort((left, right) => (left.sortOrder ?? 0) - (right.sortOrder ?? 0));
}

const ModuleBuilderContext = createContext<ModuleBuilderContextValue>({
  draft: createBlankDraft(),
  startCreate: () => undefined,
  startEdit: () => undefined,
  updateDraft: () => undefined,
  addOrUpdateField: () => undefined,
  removeField: () => undefined,
  addOrUpdateGoal: () => undefined,
  removeGoal: () => undefined,
  addOrUpdateReminder: () => undefined,
  removeReminder: () => undefined,
  saveDraft: async () => undefined
});

export function ModuleBuilderProvider({ children }: React.PropsWithChildren) {
  const { modules, createModule, updateModule } = useAppContext();
  const [draft, setDraft] = useState<ModuleDraft>(createBlankDraft());
  const [editingModuleId, setEditingModuleId] = useState<string | undefined>();

  const startCreate = useCallback(() => {
    setEditingModuleId(undefined);
    setDraft(createBlankDraft());
  }, []);

  const startEdit = useCallback((moduleId: string) => {
    const module = modules.find((item) => item.id === moduleId);
    if (!module) {
      return;
    }

    setEditingModuleId(moduleId);
    setDraft({
      name: module.name,
      icon: module.icon,
      color: module.color,
      weight: module.weight,
      description: module.description,
      fields: module.fields,
      goals: module.goals,
      reminders: module.reminders
    });
  }, [modules]);

  const updateDraft = useCallback((updates: Partial<ModuleDraft>) => {
    setDraft((current) => ({
      ...current,
      ...updates
    }));
  }, []);

  const addOrUpdateField = useCallback((field: ModuleField) => {
    setDraft((current) => {
      const nextFields = current.fields.some((item) => item.id === field.id)
        ? current.fields.map((item) => (item.id === field.id ? field : item))
        : [...current.fields, field];

      return {
        ...current,
        fields: sortByOrder(nextFields)
      };
    });
  }, []);

  const removeField = useCallback((fieldId: string) => {
    setDraft((current) => ({
      ...current,
      fields: current.fields.filter((item) => item.id !== fieldId),
      goals: current.goals.filter((item) => item.fieldId !== fieldId)
    }));
  }, []);

  const addOrUpdateGoal = useCallback((goal: ModuleGoal) => {
    setDraft((current) => ({
      ...current,
      goals: current.goals.some((item) => item.id === goal.id)
        ? current.goals.map((item) => (item.id === goal.id ? goal : item))
        : [...current.goals, goal]
    }));
  }, []);

  const removeGoal = useCallback((goalId: string) => {
    setDraft((current) => ({
      ...current,
      goals: current.goals.filter((item) => item.id !== goalId)
    }));
  }, []);

  const addOrUpdateReminder = useCallback((reminder: ReminderConfig) => {
    setDraft((current) => ({
      ...current,
      reminders: current.reminders.some((item) => item.id === reminder.id)
        ? current.reminders.map((item) => (item.id === reminder.id ? reminder : item))
        : [...current.reminders, reminder]
    }));
  }, []);

  const removeReminder = useCallback((reminderId: string) => {
    setDraft((current) => ({
      ...current,
      reminders: current.reminders.filter((item) => item.id !== reminderId)
    }));
  }, []);

  const saveDraft = useCallback(async () => {
    if (editingModuleId) {
      await updateModule(editingModuleId, draft);
      return;
    }

    await createModule(draft);
  }, [createModule, draft, editingModuleId, updateModule]);

  const value = useMemo(() => ({
    draft,
    editingModuleId,
    startCreate,
    startEdit,
    updateDraft,
    addOrUpdateField,
    removeField,
    addOrUpdateGoal,
    removeGoal,
    addOrUpdateReminder,
    removeReminder,
    saveDraft
  }), [
    addOrUpdateField,
    addOrUpdateGoal,
    addOrUpdateReminder,
    draft,
    editingModuleId,
    removeField,
    removeGoal,
    removeReminder,
    saveDraft,
    startCreate,
    startEdit,
    updateDraft
  ]);

  return (
    <ModuleBuilderContext.Provider value={value}>
      {children}
    </ModuleBuilderContext.Provider>
  );
}

export function useModuleBuilder() {
  return useContext(ModuleBuilderContext);
}
