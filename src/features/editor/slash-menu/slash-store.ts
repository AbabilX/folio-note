import { create } from "zustand";
import type { SlashItem } from "./slash-items";
import { wrapIndex } from "./wrap-index";

interface SlashState {
  open: boolean;
  items: SlashItem[];
  selected: number;
  rect: DOMRect | null;
  choose: (item: SlashItem) => void;
  show: (items: SlashItem[], rect: DOMRect | null, choose: (item: SlashItem) => void) => void;
  hide: () => void;
  move: (step: number) => void;
  handleKey: (key: string) => boolean;
}

export const useSlashStore = create<SlashState>((set, get) => ({
  open: false,
  items: [],
  selected: 0,
  rect: null,
  choose: () => {},

  show: (items, rect, choose) => {
    const sameItems = get().open && get().items.length === items.length;
    set({ open: true, items, rect, choose, selected: sameItems ? get().selected : 0 });
  },

  hide: () => set({ open: false, items: [], rect: null, selected: 0 }),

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
