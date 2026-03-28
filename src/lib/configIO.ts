import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";

import { importFileSchema } from "./validation";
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
  const fileUri = `${FileSystem.cacheDirectory ?? FileSystem.documentDirectory}${fileName}`;
  await FileSystem.writeAsStringAsync(fileUri, payload, { encoding: FileSystem.EncodingType.UTF8 });
  await Sharing.shareAsync(fileUri);
}

export async function exportAllModules(modules: ModuleConfig[]) {
  const payload = JSON.stringify(serializeModuleBundle(modules), null, 2);
  const fileUri = `${FileSystem.cacheDirectory ?? FileSystem.documentDirectory}lifepulse_all_modules.json`;
  await FileSystem.writeAsStringAsync(fileUri, payload, { encoding: FileSystem.EncodingType.UTF8 });
  await Sharing.shareAsync(fileUri);
}

export async function importConfigFile() {
  const result = await DocumentPicker.getDocumentAsync({
    type: "application/json",
    multiple: false,
    copyToCacheDirectory: true
  });

  if (result.canceled || !result.assets[0]) {
    return null;
  }

  const file = result.assets[0];
  const content = await FileSystem.readAsStringAsync(file.uri, {
    encoding: FileSystem.EncodingType.UTF8
  });

  return importFileSchema.parse(JSON.parse(content));
}
