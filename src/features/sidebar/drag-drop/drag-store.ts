import { create } from "zustand";
import type { DropZone } from "./drop-target";

interface DragState {
  draggedId: number | null;
  hover: { id: number; zone: DropZone } | null;
  start: (id: number) => void;
  setHover: (hover: { id: number; zone: DropZone } | null) => void;
  end: () => void;
}

export const useDragStore = create<DragState>((set) => ({
  draggedId: null,
  hover: null,
  start: (id) => set({ draggedId: id, hover: null }),
  setHover: (hover) => set({ hover }),
  end: () => set({ draggedId: null, hover: null }),
}));
