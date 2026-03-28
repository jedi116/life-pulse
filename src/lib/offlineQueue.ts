import type { EntryValue, OfflineQueueItem } from "../types";

export function createOfflineQueueItem(moduleId: string, date: string, values: EntryValue[]): OfflineQueueItem {
  return {
    id: `queue_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    type: "entry_upsert",
    payload: {
      moduleId,
      date,
      values
    },
    createdAt: new Date().toISOString(),
    retryCount: 0,
    status: "pending"
  };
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

