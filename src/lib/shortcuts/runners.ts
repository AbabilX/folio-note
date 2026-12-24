import type { ShortcutActionId } from "./actions";

export interface RunnerRef {
  current: (event: KeyboardEvent) => boolean | void;
}

const runners = new Map<ShortcutActionId, Set<RunnerRef>>();

function noKeyEvent(): KeyboardEvent {
  const event = {
    key: "",
    code: "",
    metaKey: false,
    ctrlKey: false,
    shiftKey: false,
    altKey: false,
    target: null,
    preventDefault: () => undefined,
    stopPropagation: () => undefined,
  };
  return event as unknown as KeyboardEvent;
}

export function registerRunner(id: ShortcutActionId, runner: RunnerRef) {
  const found = runners.get(id) ?? new Set<RunnerRef>();
  runners.set(id, found.add(runner));
  return () => {
    found.delete(runner);
  };
}

export function hasRunner(id: ShortcutActionId): boolean {
  return (runners.get(id)?.size ?? 0) > 0;
}

export function runShortcutAction(id: ShortcutActionId): boolean {
  for (const runner of runners.get(id) ?? []) {
    if (runner.current(noKeyEvent()) !== false) return true;
  }
  return false;
}
