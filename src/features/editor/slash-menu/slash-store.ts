import { create } from "zustand";
import type { SlashItem } from "./slash-items";
import { wrapIndex } from "./wrap-index";

interface SlashState {
  open: boolean;
  items: SlashItem[];
  searching: boolean;
  selected: number;
  rect: DOMRect | null;
  owner: unknown;
  openedByPlus: boolean;
  choose: (item: SlashItem) => void;
  show: (items: SlashItem[], rect: DOMRect | null, choose: (item: SlashItem) => void, owner: unknown, query: string) => void;
  openFromPlus: () => void;
  hide: () => void;
  move: (step: number) => void;
  handleKey: (key: string) => boolean;
}

export const useSlashStore = create<SlashState>((set, get) => ({
  open: false,
  items: [],
  searching: false,
  selected: 0,
  rect: null,
  owner: null,
  openedByPlus: false,
  choose: () => {},

  show: (items, rect, choose, owner, query) => {
    const shown = get().open ? get().items : [];
    const sameItems = shown.length === items.length && items.every((item, index) => item.id === shown[index].id);
    set({ open: true, items, searching: query.trim() !== "", rect, choose, owner, selected: sameItems ? get().selected : 0 });
  },

  openFromPlus: () => set({ openedByPlus: true }),

  hide: () => set({ open: false, items: [], rect: null, owner: null, openedByPlus: false, selected: 0 }),

  move: (step) => set({ selected: wrapIndex(get().selected, step, get().items.length) }),

  handleKey: (key) => {
    const { open, items, selected, choose, move } = get();
    if (!open) return false;
    if (key === "ArrowDown") {
      move(1);
      return true;
    }
    if (key === "ArrowUp") {
      move(-1);
      return true;
    }
    if (key === "Enter" && items[selected]) {
      choose(items[selected]);
      return true;
    }
    return false;
  },
}));
