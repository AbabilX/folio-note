import { create } from "zustand";

export type MapScope = "space" | "all";

interface FileMapState {
  open: boolean;
  scope: MapScope;
  showFolders: boolean;
  query: string;
  openMap: () => void;
  closeMap: () => void;
  toggleMap: () => void;
  setScope: (scope: MapScope) => void;
  toggleFolders: () => void;
  setQuery: (query: string) => void;
}

export const useFileMapStore = create<FileMapState>((set) => ({
  open: false,
  scope: "space",
  showFolders: false,
  query: "",
  openMap: () => set({ open: true }),
  closeMap: () => set({ open: false }),
  toggleMap: () => set((state) => ({ open: !state.open })),
  setScope: (scope) => set({ scope }),
  toggleFolders: () => set((state) => ({ showFolders: !state.showFolders })),
  setQuery: (query) => set({ query }),
}));
