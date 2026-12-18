import { create } from "zustand";
import { loadAttachment, rememberAttachment } from "../lib/attachment-cache";
import type { Attachment } from "../lib/types";
import { usePanesStore } from "./panes-store";
import { useToastStore } from "./toast-store";

interface ViewerState {
  attachment: Attachment | null;
  lightbox: Attachment | null;
  openLightbox: (attachment: Attachment) => void;
  closeLightbox: () => void;
  open: (attachment: Attachment) => void;
  openById: (id: string) => Promise<void>;
  expand: (attachment: Attachment) => void;
  close: () => void;
}

export const useViewerStore = create<ViewerState>((set, get) => ({
  attachment: null,
  lightbox: null,
  openLightbox: (attachment) => {
    rememberAttachment(attachment);
    set({ lightbox: attachment });
  },
  closeLightbox: () => set({ lightbox: null }),
  open: (attachment) => {
    rememberAttachment(attachment);
    usePanesStore.getState().openSide({ kind: "file", attachmentId: attachment.id, title: attachment.name });
  },
  openById: async (id) => {
    try {
      get().open(await loadAttachment(id));
    } catch (error) {
      useToastStore.getState().show(String(error));
    }
  },
  expand: (attachment) => set({ attachment }),
  close: () => set({ attachment: null }),
}));
