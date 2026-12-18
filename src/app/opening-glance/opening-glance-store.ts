import { create } from "zustand";

interface OpeningGlanceState {
  replayCount: number;
  replay: () => void;
}

export const useOpeningGlanceStore = create<OpeningGlanceState>((set) => ({
  replayCount: 0,
  replay: () => set((state) => ({ replayCount: state.replayCount + 1 })),
}));
