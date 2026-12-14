import type { AlertCategory, GeneralAlert } from "../../types/api";

/** 카테고리별로 사용자가 마지막으로 본 공지의 firstSeenAt */
export type AlertsViewedAt = Partial<Record<AlertCategory, number>>;
export type NewAlertCounts = Partial<Record<AlertCategory, number>>;

export const ALERTS_VIEWED_AT_KEY = "alertsViewedAt";

// 작성일에 시각이 없는 게시판(취창업)과 시간대 차이를 감안한 여유.
const PUBLISHED_DATE_TOLERANCE_MS = 36 * 60 * 60 * 1000;

/**
 * 동기화로 받은 공지에 캐시에 처음 들어온 시각을 붙인다.
 * - 최초 동기화(previousFetchedAt 없음)는 기준선이므로 붙이지 않는다.
 * - 글 삭제 등으로 첫 페이지에 밀려 들어온 오래된 글에도 붙이지 않는다.
 */
export const stampFirstSeenAt = (
  fetched: GeneralAlert[],
  previous: ReadonlyMap<string, GeneralAlert>,
  getKey: (alert: GeneralAlert) => string,
  previousFetchedAt: number | undefined,
  now: number,
): GeneralAlert[] =>
  fetched.map((alert) => {
    const known = previous.get(getKey(alert));
    if (known) {
      return known.firstSeenAt === undefined
        ? alert
        : { ...alert, firstSeenAt: known.firstSeenAt };
    }

    const isRecent =
      previousFetchedAt !== undefined &&
      Date.parse(alert.publishedAt) >=
        previousFetchedAt - PUBLISHED_DATE_TOLERANCE_MS;
    return isRecent ? { ...alert, firstSeenAt: now } : alert;
  });

export const isNewAlert = (alert: GeneralAlert, viewedAt: AlertsViewedAt) =>
  alert.firstSeenAt !== undefined &&
  alert.firstSeenAt > (viewedAt[alert.category] ?? 0);

export const countNewAlerts = (
  alerts: GeneralAlert[],
  viewedAt: AlertsViewedAt,
): NewAlertCounts => {
  const counts: NewAlertCounts = {};
  for (const alert of alerts) {
    if (isNewAlert(alert, viewedAt)) {
      counts[alert.category] = (counts[alert.category] ?? 0) + 1;
    }
  }
  return counts;
};

/** 화면에 보여준 공지까지 확인 시점을 옮긴다. 바뀐 게 없으면 같은 객체를 돌려준다. */
export const advanceViewedAt = (
  viewedAt: AlertsViewedAt,
  shown: GeneralAlert[],
): AlertsViewedAt => {
  let next = viewedAt;
  for (const alert of shown) {
    if (alert.firstSeenAt !== undefined && isNewAlert(alert, next)) {
      next = { ...next, [alert.category]: alert.firstSeenAt };
    }
  }
  return next;
};
