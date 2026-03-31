import { DEFAULT_USER_SETTINGS } from "../../src/lib/constants";
import { isFieldFilled } from "../../src/lib/scoring";
import { prebuiltModules } from "../../src/data/prebuiltModules";
import type { FieldValue, ModuleConfig, ModuleDefinition } from "../../src/types";
import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";

type EntryValue = {
  fieldId: string;
  value: FieldValue;
};

export async function seedDefaultModules(ctx: MutationCtx, userId: Id<"users">) {
  const now = new Date().toISOString();

  for (const [index, module] of prebuiltModules.entries()) {
    await ctx.db.insert("modules", {
      userId,
      name: module.name,
      description: module.description,
      icon: module.icon,
      color: module.color,
      weight: module.weight,
      isActive: true,
      isBuiltIn: true,
      sortOrder: index + 1,
      createdAt: now,
      updatedAt: now,
      fields: module.fields,
      goals: module.goals,
      reminders: module.reminders
    });
  }
}

export async function insertModuleFromDefinition(
  ctx: MutationCtx,
  userId: Id<"users">,
  definition: ModuleDefinition,
  sortOrder: number,
  isBuiltIn = false
) {
  const now = new Date().toISOString();

  return ctx.db.insert("modules", {
    userId,
    name: definition.name,
    description: definition.description,
    icon: definition.icon,
    color: definition.color,
    weight: definition.weight,
    isActive: true,
    isBuiltIn,
    sortOrder,
    createdAt: now,
    updatedAt: now,
    fields: definition.fields,
    goals: definition.goals,
    reminders: definition.reminders
  });
}

export function mergeEntryValues(existingValues: EntryValue[], nextValues: EntryValue[]) {
  const map = new Map(existingValues.map((item) => [item.fieldId, item.value]));

  nextValues.forEach((item) => {
    map.set(item.fieldId, item.value);
  });

  return Array.from(map.entries()).map(([fieldId, value]) => ({
    fieldId,
    value
  }));
}

export function computeModuleCompletion(module: Pick<ModuleConfig, "fields">, values: EntryValue[]) {
  const requiredFields = module.fields.filter((field) => field.required);
  return requiredFields.every((field) => isFieldFilled(field, values.find((item) => item.fieldId === field.id)?.value));
}

export function resolveUserDefaults() {
  return DEFAULT_USER_SETTINGS;
}
