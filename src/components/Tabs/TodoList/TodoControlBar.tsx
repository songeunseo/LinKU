import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowUpDown } from "lucide-react";
import { TodoItem } from "@/types/todo";
import type { SortMethod } from "@/hooks/useTodoSettings";
import TodoExportButton from "./TodoExportButton";

interface TodoControlBarProps {
  sortMethod: SortMethod;
  tags: string[];
  activeTag: string;
  todoItems: TodoItem[];
  onSortMethodChange: () => void;
  onTagChange: (tag: string) => void;
}

/**
 * Todo 목록 상단 제어 바
 * 태그 필터(전체 / 과제 / 시험 / 온라인강의 ...), 정렬, 복사 버튼을 포함
 */
const TodoControlBar = ({
  sortMethod,
  tags,
  activeTag,
  todoItems,
  onSortMethodChange,
  onTagChange,
}: TodoControlBarProps) => {
  return (
    <div className="flex items-center justify-between gap-2">
      <div
        className="flex min-w-0 flex-1 flex-wrap gap-2"
        role="group"
        aria-label="Todo 태그 필터"
      >
        {tags.map((tag) => (
          <Badge
            key={tag}
            asChild
            variant={activeTag === tag ? "default" : "outline"}
            className="cursor-pointer"
          >
            <button
              type="button"
              aria-pressed={activeTag === tag}
              onClick={() => onTagChange(tag)}
            >
              {tag}
            </button>
          </Badge>
        ))}
      </div>
      <div className="flex shrink-0 gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onSortMethodChange}
          aria-pressed={sortMethod === "dday-asc"}
          aria-label={`마감일 정렬: ${
            sortMethod === "dday-asc" ? "오름차순" : "내림차순"
          }`}
          className="gap-1.5"
        >
          <ArrowUpDown className="h-4 w-4" />
          {sortMethod === 'dday-asc' ? '오름차순' : '내림차순'}
        </Button>
        <TodoExportButton todoItems={todoItems} />
      </div>
    </div>
  );
};

export default TodoControlBar;
