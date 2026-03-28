import { prebuiltModules } from "../src/data/prebuiltModules";

export const defaultModuleTemplates = prebuiltModules;

export async function initializeDefaultModules() {
  return defaultModuleTemplates;
}

