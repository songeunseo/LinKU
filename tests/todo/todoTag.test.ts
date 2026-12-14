import assert from "node:assert/strict";
import test from "node:test";

import {
  ALL_TODO_TAG,
  getAvailableTodoTags,
  getTodoTag,
  matchesTodoTag,
} from "../../src/utils/todo/todoTag.ts";

const ecampus = (title: string, gubun = "") => ({
  type: "ecampus" as const,
  id: `ecampus-${title}`,
  title,
  subject: "거대언어모델의이해",
  dDay: "D-3",
  dueDate: "2026.12.13 오후 11:59",
  kj: "KJ",
  gubun,
  seq: "1",
});

const custom = {
  type: "custom" as const,
  id: "custom-1",
  title: "알고리즘 공부",
  dDay: "D-1",
  dueDate: "2026.12.01",
  dueTime: "23:59",
  completed: false,
  createdAt: 0,
};

test("gubun으로 과제와 온라인강의를 분류한다", () => {
  assert.equal(getTodoTag(ecampus("1주차 과제", "report")), "과제");
  assert.equal(getTodoTag(ecampus("3주차 강의", "lecture_weeks")), "온라인강의");
});

test("gubun을 모르면 제목 접두어로 분류하고 띄어쓰기를 무시한다", () => {
  assert.equal(getTodoTag(ecampus("[시험] 기말고사 (시험시간 : 분)")), "시험");
  assert.equal(getTodoTag(ecampus("[온라인 강의] 10주차")), "온라인강의");
  assert.equal(getTodoTag(ecampus("[퀴즈] 5주차")), "퀴즈");
  assert.equal(getTodoTag(ecampus("접두어 없음")), null);
});

test("직접 추가한 Todo는 태그 없이 전체에서만 보인다", () => {
  assert.equal(getTodoTag(custom), null);
  assert.equal(matchesTodoTag(custom, ALL_TODO_TAG), true);
  assert.equal(matchesTodoTag(custom, "과제"), false);
});

test("기본 태그는 항상 노출하고 그 밖의 태그는 있을 때만 붙인다", () => {
  assert.deepEqual(getAvailableTodoTags([]), [
    "전체",
    "과제",
    "시험",
    "온라인강의",
  ]);
  assert.deepEqual(
    getAvailableTodoTags([
      ecampus("[퀴즈] 5주차"),
      ecampus("[과제] 기말제출물", "report"),
      ecampus("[토론] 3주차"),
    ]),
    ["전체", "과제", "시험", "온라인강의", "퀴즈", "토론"],
  );
});
