import type { TodoItem } from "@/types/todo";

/** Todo 필터 칩에서 "전부 보기"를 뜻하는 값 */
export const ALL_TODO_TAG = "전체";

/** 항상 칩으로 노출하는 기본 태그 (표시 순서) */
export const PRIMARY_TODO_TAGS = ["과제", "시험", "온라인강의"] as const;

// eCampus가 내려주는 gubun 값 중 의미가 확실한 것만 매핑한다.
const GUBUN_TAGS: Record<string, string> = {
  report: "과제",
  lecture_weeks: "온라인강의",
};

const TITLE_TAG_PATTERN = /^\s*\[([^\]]+)\]/u;

/**
 * Todo의 분류 태그를 구한다.
 * eCampus 항목은 gubun을 우선 보고, 없으면 제목 앞 "[과제]" 같은 접두어를 쓴다.
 * 직접 추가한 Todo는 태그가 없어 "전체"에서만 보인다.
 */
export const getTodoTag = (todo: TodoItem): string | null => {
  if (todo.type !== "ecampus") {
    return null;
  }

  const gubunTag = GUBUN_TAGS[todo.gubun];
  if (gubunTag) {
    return gubunTag;
  }

  const titleTag = todo.title.match(TITLE_TAG_PATTERN)?.[1];
  // "온라인 강의"와 "온라인강의"처럼 띄어쓰기만 다른 접두어를 하나로 묶는다.
  return titleTag ? titleTag.replace(/\s+/gu, "") : null;
};

/**
 * 필터 칩 목록: 전체 + 기본 태그 + 현재 목록에 있는 그 밖의 태그(퀴즈, 토론 등)
 */
export const getAvailableTodoTags = (todos: TodoItem[]): string[] => {
  const primary: readonly string[] = PRIMARY_TODO_TAGS;
  const extras = new Set<string>();

  for (const todo of todos) {
    const tag = getTodoTag(todo);
    if (tag && !primary.includes(tag)) {
      extras.add(tag);
    }
  }

  return [ALL_TODO_TAG, ...primary, ...[...extras].sort((a, b) =>
    a.localeCompare(b, "ko-KR"),
  )];
};

export const matchesTodoTag = (todo: TodoItem, tag: string) =>
  tag === ALL_TODO_TAG || getTodoTag(todo) === tag;
