import { useEffect, useState } from "react";

import { getCachedAlerts } from "@/apis";
import { PUBLIC_ALERT_CACHE_KEY_PREFIX } from "@/apis/public-alert-cache";
import {
  ALERTS_VIEWED_AT_KEY,
  countNewAlerts,
  type AlertsViewedAt,
  type NewAlertCounts,
} from "@/utils/alerts/newAlerts";
import {
  addStorageChangeListener,
  getStorage,
  isExtensionEnvironment,
} from "@/utils/chrome";
import { captureErrorLog } from "@/utils/logger";

/** 아직 보지 않은 새 공지 수를 카테고리별로 구독한다. */
export function useNewAlertCounts(): NewAlertCounts {
  const [counts, setCounts] = useState<NewAlertCounts>({});

  useEffect(() => {
    if (!isExtensionEnvironment()) return;
    let latestRequest = 0;

    const refresh = async () => {
      const request = ++latestRequest;
      try {
        const [alerts, viewedAt] = await Promise.all([
          getCachedAlerts(),
          getStorage<AlertsViewedAt>(ALERTS_VIEWED_AT_KEY),
        ]);
        if (request === latestRequest) {
          setCounts(countNewAlerts(alerts, viewedAt ?? {}));
        }
      } catch (error) {
        captureErrorLog("[Alerts] Failed to count new alerts:", error);
      }
    };

    void refresh();
    const removeListener = addStorageChangeListener((changes, areaName) => {
      if (
        areaName === "local" &&
        Object.keys(changes).some(
          (key) =>
            key === ALERTS_VIEWED_AT_KEY ||
            key.startsWith(PUBLIC_ALERT_CACHE_KEY_PREFIX),
        )
      ) {
        void refresh();
      }
    });

    return () => {
      latestRequest = -1;
      removeListener();
    };
  }, []);

  return counts;
}
