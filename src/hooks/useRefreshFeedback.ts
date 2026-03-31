import { useCallback, useState } from "react";

import { triggerSelectionHaptic } from "../services/haptics";

function delay(duration: number) {
  return new Promise((resolve) => {
    setTimeout(resolve, duration);
  });
}

export function useRefreshFeedback(action?: () => Promise<void> | void, minimumDuration = 700) {
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    if (refreshing) {
      return;
    }

    const startedAt = Date.now();
    setRefreshing(true);
    void triggerSelectionHaptic();

    try {
      await action?.();
    } finally {
      const elapsed = Date.now() - startedAt;
      if (elapsed < minimumDuration) {
        await delay(minimumDuration - elapsed);
      }
      setRefreshing(false);
    }
  }, [action, minimumDuration, refreshing]);

  return { refreshing, onRefresh };
}
