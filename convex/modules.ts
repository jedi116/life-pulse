import type { ModuleDraft } from "../src/types";

export async function createModule(args: ModuleDraft) {
  return args;
}

export async function updateModule(args: { moduleId: string; updates: Partial<ModuleDraft> }) {
  return args;
}

export async function deleteModule(args: { moduleId: string }) {
  return args;
}

export async function reorderModules(args: { orderedIds: string[] }) {
  return args;
}

export async function toggleModuleActive(args: { moduleId: string; isActive: boolean }) {
  return args;
}

