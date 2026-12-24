import type { EditorView } from "@tiptap/pm/view";
import { create } from "zustand";

export interface OpenCalloutMenu {
  view: EditorView;
  position: number;
  icon: string;
  rect: DOMRect;
}

interface CalloutMenuState {
  open: OpenCalloutMenu | null;
  show: (open: OpenCalloutMenu) => void;
  close: () => void;
}

export const useCalloutMenuStore = create<CalloutMenuState>((set) => ({
  open: null,
  show: (open) => set({ open }),
  close: () => set({ open: null }),
}));
