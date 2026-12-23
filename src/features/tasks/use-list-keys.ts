import { useEffect, useRef, type FocusEvent, type KeyboardEvent } from "react";
import { useTasksPageStore } from "../../stores/tasks-page-store";
import { taskKeyAction } from "./model/task-keys";

const ROW = "[data-task-row]";

export function useListKeys(changes: unknown) {
  const listRef = useRef<HTMLDivElement>(null);
  const focused = useRef<{ key: string; index: number } | null>(null);
  const rows = () => Array.from(listRef.current?.querySelectorAll<HTMLElement>(ROW) ?? []);

  useEffect(() => {
    const last = focused.current;
    if (!last || document.activeElement !== document.body) return;
    const all = rows();
    const next = all.find((row) => row.dataset.taskRow === last.key) ?? all[Math.min(last.index, all.length - 1)];
    next?.focus({ preventScroll: true });
  }, [changes]);

  function onFocus(event: FocusEvent) {
    const row = (event.target as HTMLElement).closest<HTMLElement>(ROW);
    if (row) focused.current = { key: row.dataset.taskRow ?? "", index: rows().indexOf(row) };
  }

  function onKeyDown(event: KeyboardEvent) {
    const target = event.target as HTMLElement;
    if (event.defaultPrevented || !event.currentTarget.contains(target)) return;
    const row = target.closest<HTMLElement>(ROW);
    if (!row) return;
    const all = rows();
    const { key, metaKey, ctrlKey, altKey, shiftKey } = event;
    const action = taskKeyAction({ key, metaKey, ctrlKey, altKey, shiftKey, onRow: target === row, index: all.indexOf(row), count: all.length });
    if (!action) return;
    event.preventDefault();
    if (action.type === "move") all[action.index].focus();
    else if (action.type === "close") useTasksPageStore.getState().closeTasks();
    else row.querySelector<HTMLElement>(`[data-task-action="${action.type}"]`)?.click();
  }

  return { listRef, onKeyDown, onFocus, focusFirst: () => rows()[0]?.focus() };
}
