import assert from "node:assert/strict";
import test from "node:test";

import type { AlertCategory, GeneralAlert } from "../../src/types/api.ts";
import {
  advanceViewedAt,
  countNewAlerts,
  isNewAlert,
  stampFirstSeenAt,
} from "../../src/utils/alerts/newAlerts.ts";

const HOUR = 60 * 60 * 1000;
const NOW = Date.parse("2026-12-15T12:00:00Z");
const LAST_FETCH = NOW - HOUR;

const alert = (
  url: string,
  publishedAt: string,
  category: AlertCategory = "학사",
  firstSeenAt?: number,
): GeneralAlert => ({
  alertId: -1,
  title: url,
  content: "",
  category,
  url,
  publishedAt,
  ...(firstSeenAt === undefined ? {} : { firstSeenAt }),
});
const getKey = (item: GeneralAlert) => item.url ?? "";
const stamp = (
  fetched: GeneralAlert[],
  cached: GeneralAlert[],
  fetchedAt?: number,
) =>
  stampFirstSeenAt(
    fetched,
    new Map(cached.map((item) => [getKey(item), item])),
    getKey,
    fetchedAt,
    NOW,
  ).map((item) => item.firstSeenAt);

test("최초 동기화한 공지는 새 공지로 치지 않는다", () => {
  assert.deepEqual(stamp([alert("a", "2026-12-15T11:30:00Z")], []), [
    undefined,
  ]);
});

test("이후에 올라온 공지만 새 공지이며 날짜만 있는 공지도 잡는다", () => {
  assert.deepEqual(
    stamp(
      [
        alert("timed", "2026-12-15T11:30:00Z"),
        alert("date-only", "2026-12-15T00:00:00Z"),
        alert("shifted-old", "2026-11-01T00:00:00Z"),
      ],
      [],
      LAST_FETCH,
    ),
    [NOW, NOW, undefined],
  );
});

test("다시 받은 공지는 처음 들어온 시각을 유지한다", () => {
  const cached = [
    alert("a", "2026-12-15T09:00:00Z", "학사", 123),
    alert("b", "2026-12-15T09:00:00Z"),
  ];
  assert.deepEqual(
    stamp(
      [
        alert("a", "2026-12-15T09:00:00Z"),
        alert("b", "2026-12-15T09:00:00Z"),
      ],
      cached,
      LAST_FETCH,
    ),
    [123, undefined],
  );
});

test("본 카테고리만 확인 처리하고 나머지 개수는 남긴다", () => {
  const academic = alert("a", "2026-12-15T09:00:00Z", "학사", 100);
  const cse = alert("b", "2026-12-15T09:00:00Z", "컴공", 100);
  assert.deepEqual(countNewAlerts([academic, cse], {}), { 학사: 1, 컴공: 1 });

  const viewedAt = advanceViewedAt({}, [academic]);
  assert.equal(isNewAlert(academic, viewedAt), false);
  assert.deepEqual(countNewAlerts([academic, cse], viewedAt), { 컴공: 1 });
  assert.equal(advanceViewedAt(viewedAt, [academic]), viewedAt);
});
