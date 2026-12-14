import { useEffect, useMemo, useRef, useState } from "react";
import { getAlerts, getCachedAlerts } from "@/apis";
import type { Alert, AlertCategory } from "@/types/api";
import { getStorage, setStorage } from "@/utils/chrome";
import { toast } from "sonner";
import AlertItem from "./AlertItem";
import AlertSearch from "./AlertSearch";
import NewAlertDot from "./NewAlertDot";
import { Badge } from "@/components/ui/badge";
import { captureErrorLog } from "@/utils/logger";
import { sendAlertsView } from "@/utils/analytics";
import { matchesAlertQuery } from "./alertSearchUtils";
import { useNewAlertCounts } from "@/hooks/useNewAlertCounts";
import {
  advanceViewedAt,
  ALERTS_VIEWED_AT_KEY,
  isNewAlert,
  type AlertsViewedAt,
} from "@/utils/alerts/newAlerts";

const ALERT_CATEGORY_KEY = "alertCategory";

const categories: { value: AlertCategory | undefined; label: string }[] = [
  { value: undefined, label: "전체" },
  { value: "일반", label: "일반" },
  { value: "학사", label: "학사" },
  { value: "학생", label: "학생" },
  { value: "장학", label: "장학" },
  { value: "취창업", label: "취창업" },
  { value: "국제", label: "국제" },
  { value: "컴공", label: "컴공" },
];

// A category saved by an older build may no longer exist (e.g. a renamed
// source). Restoring it would read an orphaned cache, so fall back to "전체".
const isKnownCategory = (value: unknown): value is AlertCategory =>
  categories.some(
    (category) => category.value !== undefined && category.value === value,
  );

const Alerts = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<
    AlertCategory | undefined
  >();
  const [searchQuery, setSearchQuery] = useState("");
  // 탭을 연 시점의 확인 기록. 보는 동안 점이 사라지지 않도록 고정해 둔다.
  const [initialViewedAt, setInitialViewedAt] = useState<AlertsViewedAt>({});
  const viewedAtRef = useRef<AlertsViewedAt>({});
  const newAlertCounts = useNewAlertCounts();

  const filteredAlerts = useMemo(
    () => alerts.filter((alert) => matchesAlertQuery(alert, searchQuery)),
    [alerts, searchQuery],
  );
  const hasSearchQuery = searchQuery.trim().length > 0;

  useEffect(() => {
    let cancelled = false;

    const initialize = async () => {
      let savedCategory: AlertCategory | undefined;
      try {
        savedCategory = await getStorage<AlertCategory>(ALERT_CATEGORY_KEY);
      } catch (error) {
        captureErrorLog("[Alerts] Failed to restore category:", error);
        if (!cancelled) {
          toast.error("저장된 공지 설정을 불러오지 못했습니다.");
        }
      }
      let viewedAt: AlertsViewedAt = {};
      try {
        viewedAt =
          (await getStorage<AlertsViewedAt>(ALERTS_VIEWED_AT_KEY)) ?? {};
      } catch (error) {
        captureErrorLog("[Alerts] Failed to restore viewed state:", error);
      }
      if (cancelled) return;
      viewedAtRef.current = viewedAt;
      setInitialViewedAt(viewedAt);
      if (!isKnownCategory(savedCategory)) {
        savedCategory = undefined;
      }
      setSelectedCategory(savedCategory);
      setIsInitialized(true);
      void sendAlertsView("all", savedCategory ?? "전체");
    };

    void initialize();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!isInitialized) return;
    let cancelled = false;

    const loadAlerts = async () => {
      const params = selectedCategory ? { category: selectedCategory } : undefined;
      let hasCachedAlerts = false;
      setIsLoading(true);

      try {
        const cachedAlerts = await getCachedAlerts(params);
        if (cancelled) return;
        if (cachedAlerts.length > 0) {
          hasCachedAlerts = true;
          setAlerts(cachedAlerts);
          setIsLoading(false);
        } else {
          setAlerts([]);
        }

        const result = await getAlerts(params);
        if (cancelled) return;
        if (result.success && result.data) {
          setAlerts(result.data);
        } else if (!hasCachedAlerts) {
          toast.error(
            result.error?.message || "공지사항을 불러오는데 실패했습니다.",
          );
        }
      } catch (error) {
        if (cancelled) return;
        captureErrorLog("Error fetching alerts:", error);
        if (!hasCachedAlerts) {
          toast.error("공지사항을 불러오는 중 오류가 발생했습니다.");
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    void loadAlerts();
    return () => {
      cancelled = true;
    };
  }, [isInitialized, selectedCategory]);

  // 목록에 보여준 공지는 확인한 것으로 저장한다. 다음에 열면 점이 없어진다.
  useEffect(() => {
    const next = advanceViewedAt(viewedAtRef.current, alerts);
    if (next === viewedAtRef.current) return;
    viewedAtRef.current = next;
    setStorage({ [ALERTS_VIEWED_AT_KEY]: next }).catch((error) => {
      captureErrorLog("[Alerts] Failed to persist viewed state:", error);
    });
  }, [alerts]);

  const handleCategoryChange = async (category: AlertCategory | undefined) => {
    const previousCategory = selectedCategory;
    setSelectedCategory(category);
    try {
      await setStorage({ [ALERT_CATEGORY_KEY]: category ?? null });
    } catch (error) {
      setSelectedCategory((current) =>
        current === category ? previousCategory : current,
      );
      captureErrorLog("[Alerts] Failed to persist category:", error);
      toast.error("공지 설정을 저장하지 못했습니다.");
    }
  };

  if (!isInitialized) {
    return (
      <div className="flex h-[500px] flex-col items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="flex h-[500px] flex-col">
      <div className="space-y-3 border-t p-4">
        <AlertSearch value={searchQuery} onValueChange={setSearchQuery} />
        <div className="flex flex-wrap gap-2">
          {categories.map((category) => (
            <Badge
              key={category.label}
              variant={selectedCategory === category.value ? "default" : "outline"}
              className="cursor-pointer"
              onClick={() => handleCategoryChange(category.value)}
            >
              {category.label}
              {category.value && newAlertCounts[category.value] ? (
                <NewAlertDot />
              ) : null}
            </Badge>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-4 [scrollbar-width:thin]">
        <div className="space-y-3">
          {isLoading ? (
            <div className="flex justify-center p-8">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
            </div>
          ) : filteredAlerts.length > 0 ? (
            filteredAlerts.map((alert) => (
              <AlertItem
                key={alert.url || alert.alertId}
                alert={alert}
                isNew={isNewAlert(alert, initialViewedAt)}
                searchQuery={searchQuery}
              />
            ))
          ) : (
            <div className="p-8 text-center text-muted-foreground">
              {hasSearchQuery && alerts.length > 0
                ? "검색 결과가 없습니다."
                : "공지사항이 없습니다."}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Alerts;
