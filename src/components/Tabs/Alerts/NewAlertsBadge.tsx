import { useEffect } from "react";

import { getAlerts } from "@/apis";
import { Badge } from "@/components/ui/badge";
import { useNewAlertCounts } from "@/hooks/useNewAlertCounts";
import { isExtensionEnvironment } from "@/utils/chrome";
import {
  formatTodoBadgeCount,
  TODO_BADGE_BACKGROUND_COLOR,
  TODO_BADGE_TEXT_COLOR,
} from "@/utils/todo/badge";

/** 공지사항 탭에 붙는 새 공지 개수 */
const NewAlertsBadge = () => {
  const counts = useNewAlertCounts();

  useEffect(() => {
    // 공지 탭을 열지 않아도 새 글을 알 수 있도록 TTL이 지난 source만 갱신한다.
    // 실패는 getAlerts가 기록하고, 기존 cache의 개수는 그대로 유지된다.
    if (isExtensionEnvironment()) {
      void getAlerts();
    }
  }, []);

  const total = Object.values(counts).reduce((sum, count) => sum + count, 0);
  const badgeText = formatTodoBadgeCount(total);

  if (!badgeText) {
    return null;
  }

  return (
    <Badge
      variant="default"
      className="border-none"
      aria-label={`새 공지 ${badgeText}개`}
      style={{
        backgroundColor: TODO_BADGE_BACKGROUND_COLOR,
        color: TODO_BADGE_TEXT_COLOR,
      }}
    >
      {badgeText}
    </Badge>
  );
};

export default NewAlertsBadge;
