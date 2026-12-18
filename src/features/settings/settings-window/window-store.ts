import { create } from "zustand";
import type { SectionId } from "../model/sections";

const DOUBLE_FIRE_MS = 300;

interface SettingsWindowState {
  open: boolean;
  openedAt: number;
  section: SectionId;
  show: (section?: SectionId) => void;
  close: () => void;
  toggle: () => void;
  pick: (section: SectionId) => void;
}

export const useSettingsWindow = create<SettingsWindowState>((set, get) => ({
  open: false,
  openedAt: 0,
  section: "general",
  show: (section) => set({ open: true, openedAt: get().open ? get().openedAt : Date.now(), section: section ?? get().section }),
  close: () => set({ open: false }),
  toggle: () => {
    const { open, openedAt } = get();
    if (!open) return set({ open: true, openedAt: Date.now() });
    if (Date.now() - openedAt > DOUBLE_FIRE_MS) set({ open: false });
  },
  pick: (section) => set({ section }),
}));
