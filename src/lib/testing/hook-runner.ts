import * as React from "react";

interface EffectSlot {
  deps?: unknown[];
  run?: () => void | (() => void);
  cleanup?: void | (() => void);
}

const internals = (React as unknown as Record<string, { H: unknown }>).__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;

const changed = (before: unknown[] | undefined, after: unknown[] | undefined) =>
  !before || !after || after.length !== before.length || after.some((value, index) => !Object.is(value, before[index]));

export function runHooks<T>(render: () => T) {
  const slots: unknown[] = [];
  let cursor = 0;
  let pending: EffectSlot[] = [];

  function slot<S>(create: () => S): S {
    const index = cursor++;
    if (!(index in slots)) slots[index] = create();
    return slots[index] as S;
  }

  function useMemo<V>(create: () => V, deps: unknown[]): V {
    const memo = slot(() => ({ deps, value: create() }));
    if (changed(memo.deps, deps)) Object.assign(memo, { deps, value: create() });
    return memo.value;
  }

  function useEffect(run: EffectSlot["run"], deps?: unknown[]) {
    const effect = slot<EffectSlot>(() => ({}));
    if (effect.run && !changed(effect.deps, deps)) return;
    Object.assign(effect, { run, deps });
    pending.push(effect);
  }

  function useState<V>(initial: V | (() => V)) {
    const state = slot(() => ({ value: typeof initial === "function" ? (initial as () => V)() : initial }));
    const set = (next: V | ((value: V) => V)) => {
      state.value = typeof next === "function" ? (next as (value: V) => V)(state.value) : next;
    };
    return [state.value, set] as const;
  }

  const dispatcher = {
    useState,
    useMemo,
    useEffect,
    useLayoutEffect: useEffect,
    useCallback: <V>(callback: V, deps: unknown[]) => useMemo(() => callback, deps),
    useRef: <V>(value: V) => slot(() => ({ current: value })),
    useSyncExternalStore: <V>(_subscribe: unknown, getSnapshot: () => V) => getSnapshot(),
    useContext: (context: { _currentValue: unknown }) => context._currentValue,
    useDebugValue: () => undefined,
    useId: () => slot(() => "test-id"),
  };

  return function rerender(): T {
    cursor = 0;
    pending = [];
    const before = internals.H;
    internals.H = dispatcher;
    let output: T;
    try {
      output = render();
    } finally {
      internals.H = before;
    }
    for (const effect of pending) {
      effect.cleanup?.();
      effect.cleanup = effect.run?.();
    }
    return output;
  };
}
