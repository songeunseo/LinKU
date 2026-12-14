/**
 * Todo 설정 관리 Hook (정렬, 필터, 타이머)
 */
import { useState, useEffect, useCallback } from 'react';
import { addStorageChangeListener, getStorage, setStorage } from '@/utils/chrome';
import { ALL_TODO_TAG } from '@/utils/todo/todoTag';

type SortMethod = 'dday-asc' | 'dday-desc';

const SORT_METHOD_KEY = "todoSortMethod";
const TAG_FILTER_KEY = "todoTagFilter";
const TIMER_ENABLED_KEY = "realtimeTimerEnabled";

export function useTodoSettings() {
  const [sortMethod, setSortMethod] = useState<SortMethod>('dday-desc');
  const [tagFilter, setTagFilterState] = useState<string>(ALL_TODO_TAG);
  const [timerEnabled, setTimerEnabled] = useState(true);

  /**
   * Load sort method from storage
   */
  useEffect(() => {
    const loadSortMethod = async () => {
      const saved = await getStorage<SortMethod>(SORT_METHOD_KEY);
      if (saved) {
        setSortMethod(saved);
      }
    };
    loadSortMethod();
  }, []);

  /**
   * Load tag filter from storage
   */
  useEffect(() => {
    const loadTagFilter = async () => {
      const saved = await getStorage<string>(TAG_FILTER_KEY);
      if (typeof saved === 'string' && saved) {
        setTagFilterState(saved);
      }
    };
    loadTagFilter();
  }, []);

  /**
   * Load timer setting and listen for changes
   */
  useEffect(() => {
    const loadTimerSetting = async () => {
      const enabled = await getStorage<boolean>(TIMER_ENABLED_KEY);
      setTimerEnabled(enabled ?? true);
    };
    loadTimerSetting();

    // Listen for storage changes
    const handleStorageChange = (
      changes: { [key: string]: chrome.storage.StorageChange },
      areaName: string
    ) => {
      if (areaName === "local" && changes[TIMER_ENABLED_KEY]) {
        const nextValue = changes[TIMER_ENABLED_KEY].newValue;
        setTimerEnabled(
          typeof nextValue === "boolean" ? nextValue : true,
        );
      }
    };

    return addStorageChangeListener(handleStorageChange);
  }, []);

  /**
   * Toggle sort method
   */
  const toggleSortMethod = useCallback(async () => {
    const nextMethod: SortMethod =
      sortMethod === 'dday-asc' ? 'dday-desc' : 'dday-asc';
    setSortMethod(nextMethod);
    await setStorage({ [SORT_METHOD_KEY]: nextMethod });
  }, [sortMethod]);

  /**
   * Select tag filter (과제 / 시험 / 온라인강의 ...)
   */
  const setTagFilter = useCallback(async (tag: string) => {
    setTagFilterState(tag);
    await setStorage({ [TAG_FILTER_KEY]: tag });
  }, []);

  return {
    sortMethod,
    tagFilter,
    timerEnabled,
    toggleSortMethod,
    setTagFilter,
  };
}

export type { SortMethod };
