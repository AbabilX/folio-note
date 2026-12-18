import { create } from "zustand";
import { notes } from "../lib/api-notes";
import type { Attachment } from "../lib/types";
import { useToastStore } from "./toast-store";

interface ViewerState {
  attachment: Attachment | null;
  open: (attachment: Attachment) => void;
  openById: (id: string) => Promise<void>;
  close: () => void;
}

export const useViewerStore = create<ViewerState>((set) => ({
  attachment: null,
  open: (attachment) => set({ attachment }),
  openById: async (id) => {
    try {
      set({ attachment: await notes.getAttachment(id) });
    } catch (error) {
      useToastStore.getState().show(String(error));
    }
  },
  close: () => set({ attachment: null }),
}));
