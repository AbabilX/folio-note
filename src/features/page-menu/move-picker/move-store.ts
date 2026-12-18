import { create } from "zustand";

interface MoveState {
  movingId: number | null;
  open: (id: number) => void;
  close: () => void;
}

export const useMoveStore = create<MoveState>((set) => ({
  movingId: null,
  open: (id) => set({ movingId: id }),
  close: () => set({ movingId: null }),
}));
