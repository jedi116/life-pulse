import { useAppContext } from "../contexts/AppContext";

export function useOfflineQueue() {
  const { offlineQueue, drainOfflineQueue } = useAppContext();

  return {
    offlineQueue,
    pendingCount: offlineQueue.filter((item) => item.status === "pending").length,
    failedCount: offlineQueue.filter((item) => item.status === "failed").length,
    drainOfflineQueue
  };
}

