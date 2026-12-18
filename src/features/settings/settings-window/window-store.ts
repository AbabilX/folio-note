import { create } from "zustand";
import type { SectionId } from "../model/sections";

interface SettingsWindowState {
  open: boolean;
  section: SectionId;
  show: (section?: SectionId) => void;
  close: () => void;
  toggle: () => void;
  pick: (section: SectionId) => void;
}

export const useSettingsWindow = create<SettingsWindowState>((set, get) => ({
  open: false,
  section: "general",
  show: (section) => set({ open: true, section: section ?? get().section }),
  close: () => set({ open: false }),
  toggle: () => set({ open: !get().open }),
  pick: (section) => set({ section }),
}));
