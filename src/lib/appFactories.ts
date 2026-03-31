import { DEFAULT_USER_SETTINGS } from "./constants";
import type { AppUser, ModuleConfig, ModuleDefinition } from "../types";

export function createUser(name: string, email: string): AppUser {
  const now = new Date().toISOString();

  return {
    id: `user_${Date.now()}`,
    clerkId: `local_${Date.now()}`,
    name,
    email,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    createdAt: now,
    settings: DEFAULT_USER_SETTINGS
  };
}

export function createModuleFromDefinition(userId: string, definition: ModuleDefinition, sortOrder: number, builtIn = true): ModuleConfig {
  const timestamp = new Date().toISOString();
  const slug = definition.name.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");

  return {
    ...definition,
    id: `module_${slug}_${sortOrder}`,
    userId,
    isActive: true,
    isBuiltIn: builtIn,
    sortOrder,
    createdAt: timestamp,
    updatedAt: timestamp
  };
}
