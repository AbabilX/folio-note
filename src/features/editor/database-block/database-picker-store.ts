import type { Editor } from "@tiptap/core";
import { create } from "zustand";

interface DatabasePickerState {
  editor: Editor | null;
  open: (editor: Editor) => void;
  close: () => void;
}

export const useDatabasePickerStore = create<DatabasePickerState>((set) => ({
  editor: null,
  open: (editor) => set({ editor }),
  close: () => set({ editor: null }),
}));
