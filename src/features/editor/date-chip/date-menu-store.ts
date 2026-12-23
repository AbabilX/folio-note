import type { EditorView } from "@tiptap/pm/view";
import { create } from "zustand";
import type { DateRange } from "./date-ranges";

export interface OpenDate {
  view: EditorView;
  range: DateRange;
  rect: DOMRect;
}

interface DateMenuState {
  openDate: OpenDate | null;
  open: (openDate: OpenDate) => void;
  close: () => void;
}

export const useDateMenuStore = create<DateMenuState>((set) => ({
  openDate: null,
  open: (openDate) => set({ openDate }),
  close: () => set({ openDate: null }),
}));
