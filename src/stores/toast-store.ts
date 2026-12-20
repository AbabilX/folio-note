import { create } from "zustand";

interface ToastState {
  message: string | null;
  working: boolean;
  progress: number | undefined;
  show: (message: string) => void;
  showWorking: (message: string) => void;
  setProgress: (progress: number | undefined) => void;
  hide: () => void;
}

const SHOW_MS = 4000;

export const useToastStore = create<ToastState>((set) => {
  function present(message: string, working: boolean) {
    set({ message, working, progress: undefined });
    setTimeout(() => set((state) => (state.message === message ? { message: null, working: false, progress: undefined } : state)), SHOW_MS);
  }

  return {
    message: null,
    working: false,
    progress: undefined,
    show: (message) => present(message, false),
    showWorking: (message) => present(message, true),
    setProgress: (progress) => set({ progress }),
    hide: () => set({ message: null, working: false, progress: undefined }),
  };
});
