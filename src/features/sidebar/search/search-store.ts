import { create } from "zustand";

interface SearchState {
  query: string;
  open: boolean;
  setQuery: (query: string) => void;
  openSearch: () => void;
  closeSearch: () => void;
  toggleSearch: () => void;
  clear: () => void;
}

export const useSearchStore = create<SearchState>((set) => ({
  query: "",
  open: false,
  setQuery: (query) => set({ query, open: true }),
  openSearch: () => set({ open: true }),
  closeSearch: () => set({ open: false, query: "" }),
  toggleSearch: () => set((state) => (state.open ? { open: false, query: "" } : { open: true })),
  clear: () => set({ query: "", open: false }),
}));
