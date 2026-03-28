import type { EntryValue } from "../src/types";

export async function upsertEntry(args: { moduleId: string; date: string; values: EntryValue[] }) {
  return args;
}

export async function quickLog(args: { moduleId: string; date: string; fieldId: string; value: unknown }) {
  return args;
}

export async function getEntriesForDate(args: { date: string }) {
  return args;
}

