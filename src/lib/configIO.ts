import { importFileSchema } from "./validation";
import { pickImportConfig, shareJsonPayload } from "../services/platformIO";
import type { ImportFile, ModuleConfig } from "../types";

function sanitizeFileName(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
}

export function serializeModuleConfig(module: ModuleConfig): ImportFile {
  return {
    lifepulse_version: "1.0",
    type: "module_config",
    exportedAt: new Date().toISOString(),
    module: {
      name: module.name,
      icon: module.icon,
      color: module.color,
      weight: module.weight,
      description: module.description,
      fields: module.fields,
      goals: module.goals,
      reminders: module.reminders
    }
  };
}

export function serializeModuleBundle(modules: ModuleConfig[]): ImportFile {
  return {
    lifepulse_version: "1.0",
    type: "module_bundle",
    exportedAt: new Date().toISOString(),
    modules: modules.map((module) => serializeModuleConfig(module).module!).filter(Boolean)
  };
}

export async function exportModuleConfig(module: ModuleConfig) {
  const payload = JSON.stringify(serializeModuleConfig(module), null, 2);
  const fileName = `${sanitizeFileName(module.name)}.lifepulse.json`;
  await shareJsonPayload("module", fileName, payload);
}

export async function exportAllModules(modules: ModuleConfig[]) {
  const payload = JSON.stringify(serializeModuleBundle(modules), null, 2);
  await shareJsonPayload("bundle", "lifepulse_all_modules.json", payload);
}

export async function importConfigFile() {
  const payload = await pickImportConfig();
  return payload ? importFileSchema.parse(payload) : null;
}
