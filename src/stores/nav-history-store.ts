import { create } from "zustand";

export interface NavEntry {
  spaceId: number;
  pageId: number;
}

const MAX_HISTORY_ENTRIES = 100;

interface NavHistoryState {
  entries: NavEntry[];
  index: number;
  visit: (spaceId: number, pageId: number) => void;
  goBack: (isAvailable: (entry: NavEntry) => boolean) => NavEntry | null;
  goForward: (isAvailable: (entry: NavEntry) => boolean) => NavEntry | null;
  reset: () => void;
}

function sameEntry(a: NavEntry | undefined, b: NavEntry): boolean {
  return a !== undefined && a.spaceId === b.spaceId && a.pageId === b.pageId;
}

export function canGoBack(state: Pick<NavHistoryState, "index">): boolean {
  return state.index > 0;
}

export function canGoForward(state: Pick<NavHistoryState, "entries" | "index">): boolean {
  return state.index >= 0 && state.index < state.entries.length - 1;
}

export const useNavHistoryStore = create<NavHistoryState>((set, get) => ({
  entries: [],
  index: -1,

  visit: (spaceId, pageId) => {
    const next: NavEntry = { spaceId, pageId };
    const { entries, index } = get();
    if (sameEntry(entries[index], next)) return;

    const trimmed = entries.slice(0, index + 1);
    trimmed.push(next);
    const overflow = Math.max(0, trimmed.length - MAX_HISTORY_ENTRIES);
    const bounded = overflow > 0 ? trimmed.slice(overflow) : trimmed;
    set({ entries: bounded, index: bounded.length - 1 });
  },

  goBack: (isAvailable) => {
    const { entries, index } = get();
    for (let cursor = index - 1; cursor >= 0; cursor -= 1) {
      const candidate = entries[cursor];
      if (candidate && isAvailable(candidate)) {
        set({ index: cursor });
        return candidate;
      }
    }
    return null;
  },

  goForward: (isAvailable) => {
    const { entries, index } = get();
    for (let cursor = index + 1; cursor < entries.length; cursor += 1) {
      const candidate = entries[cursor];
      if (candidate && isAvailable(candidate)) {
        set({ index: cursor });
        return candidate;
      }
    }
    return null;
  },

  reset: () => set({ entries: [], index: -1 }),
}));
