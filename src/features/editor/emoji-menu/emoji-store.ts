import { create } from "zustand";
import { wrapIndex } from "../slash-menu/wrap-index";
import type { EmojiChoice } from "./search-emoji";

interface EmojiMenuState {
  open: boolean;
  items: EmojiChoice[];
  selected: number;
  rect: DOMRect | null;
  owner: unknown;
  choose: (item: EmojiChoice) => void;
  show: (items: EmojiChoice[], rect: DOMRect | null, choose: (item: EmojiChoice) => void, owner: unknown) => void;
  hide: () => void;
  handleKey: (key: string) => boolean;
}

const sameItems = (first: EmojiChoice[], second: EmojiChoice[]) => first.map((item) => item.emoji).join() === second.map((item) => item.emoji).join();

export const useEmojiStore = create<EmojiMenuState>((set, get) => ({
  open: false,
  items: [],
  selected: 0,
  rect: null,
  owner: null,
  choose: () => {},

  show: (items, rect, choose, owner) => {
    const selected = sameItems(get().items, items) ? get().selected : 0;
    set({ open: true, items, rect, choose, owner, selected });
  },

  hide: () => set({ open: false, items: [], rect: null, owner: null, selected: 0 }),

  handleKey: (key) => {
    const { open, items, selected, choose } = get();
    if (!open) return false;
    if (key === "ArrowDown" || key === "ArrowUp") {
      set({ selected: wrapIndex(selected, key === "ArrowDown" ? 1 : -1, items.length) });
      return true;
    }
    if ((key === "Enter" || key === "Tab") && items[selected]) {
      choose(items[selected]);
      return true;
    }
    return false;
  },
}));
