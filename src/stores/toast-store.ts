import { create } from "zustand";

interface ToastState {
  message: string | null;
  show: (message: string) => void;
  hide: () => void;
}

export const useToastStore = create<ToastState>((set) => ({
  message: null,
  show: (message) => {
    set({ message });
    setTimeout(() => set((state) => (state.message === message ? { message: null } : state)), 4000);
  },
  hide: () => set({ message: null }),
}));
