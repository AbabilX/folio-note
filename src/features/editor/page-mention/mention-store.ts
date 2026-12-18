import { create } from "zustand";
import type { TreeNode } from "../../../lib/types";
import { wrapIndex } from "../slash-menu/wrap-index";

interface MentionMenuState {
  open: boolean;
  pages: TreeNode[];
  selected: number;
  rect: DOMRect | null;
  owner: unknown;
  choose: (page: TreeNode) => void;
  show: (pages: TreeNode[], rect: DOMRect | null, choose: (page: TreeNode) => void, owner: unknown) => void;
  hide: () => void;
  handleKey: (key: string) => boolean;
}

export const useMentionStore = create<MentionMenuState>((set, get) => ({
  open: false,
  pages: [],
  selected: 0,
  rect: null,
  owner: null,
  choose: () => {},

  show: (pages, rect, choose, owner) => {
    const samePages = get().open && get().pages.length === pages.length;
    set({ open: true, pages, rect, choose, owner, selected: samePages ? get().selected : 0 });
  },

  hide: () => set({ open: false, pages: [], rect: null, owner: null, selected: 0 }),

  handleKey: (key) => {
    const { open, pages, selected, choose } = get();
    if (!open) return false;
    if (key === "ArrowDown" || key === "ArrowUp") {
      set({ selected: wrapIndex(selected, key === "ArrowDown" ? 1 : -1, pages.length) });
      return true;
    }
    if ((key === "Enter" || key === "Tab") && pages[selected]) {
      choose(pages[selected]);
      return true;
    }
    return false;
  },
}));
