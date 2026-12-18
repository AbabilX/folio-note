import { create } from "zustand";
import { notes } from "../../../lib/api-notes";
import { useSpacesStore } from "../../../stores/spaces-store";
import { useToastStore } from "../../../stores/toast-store";
import type { SpaceTheme } from "../model/space-theme";

interface ThemeDraftState {
  spaceId: number | null;
  theme: SpaceTheme | null;
  start: (spaceId: number, theme: SpaceTheme) => void;
  change: (theme: SpaceTheme) => void;
  cancel: () => void;
  save: () => Promise<void>;
}

export const useThemeDraft = create<ThemeDraftState>((set, get) => ({
  spaceId: null,
  theme: null,
  start: (spaceId, theme) => set({ spaceId, theme }),
  change: (theme) => set({ theme }),
  cancel: () => set({ spaceId: null, theme: null }),
  save: async () => {
    const { spaceId, theme } = get();
    if (spaceId === null || theme === null) return;
    try {
      await notes.setSpaceTheme(spaceId, theme);
      await useSpacesStore.getState().load();
    } catch (error) {
      useToastStore.getState().show(String(error));
    }
    set({ spaceId: null, theme: null });
  },
}));
