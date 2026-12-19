import { create } from "zustand";

export type MapScope = "space" | "all";
export type FocusDepth = 1 | 2;

interface FileMapState {
  open: boolean;
  scope: MapScope;
  showFolders: boolean;
  showFiles: boolean;
  hideOrphans: boolean;
  query: string;
  focusNodeId: number | null;
  focusDepth: FocusDepth;
  openMap: () => void;
  closeMap: () => void;
  toggleMap: () => void;
  setScope: (scope: MapScope) => void;
  toggleFolders: () => void;
  toggleFiles: () => void;
  toggleOrphans: () => void;
  setQuery: (query: string) => void;
  setFocus: (nodeId: number | null, depth?: FocusDepth) => void;
  setFocusDepth: (depth: FocusDepth) => void;
  clearFocus: () => void;
}

export const useFileMapStore = create<FileMapState>((set) => ({
  open: false,
  scope: "space",
  showFolders: false,
  showFiles: true,
  hideOrphans: false,
  query: "",
  focusNodeId: null,
  focusDepth: 1,
  openMap: () => set({ open: true }),
  closeMap: () => set({ open: false }),
  toggleMap: () => set((state) => ({ open: !state.open })),
  setScope: (scope) => set({ scope }),
  toggleFolders: () => set((state) => ({ showFolders: !state.showFolders })),
  toggleFiles: () => set((state) => ({ showFiles: !state.showFiles })),
  toggleOrphans: () => set((state) => ({ hideOrphans: !state.hideOrphans })),
  setQuery: (query) => set({ query }),
  setFocus: (nodeId, depth) =>
    set((state) => ({
      focusNodeId: nodeId,
      focusDepth: depth ?? state.focusDepth,
    })),
  setFocusDepth: (focusDepth) => set({ focusDepth }),
  clearFocus: () => set({ focusNodeId: null }),
}));
