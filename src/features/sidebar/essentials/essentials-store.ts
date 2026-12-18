import { create } from "zustand";
import { notes } from "../../../lib/api-notes";
import type { TreeNode } from "../../../lib/types";
import { useToastStore } from "../../../stores/toast-store";
import { pinRefusal } from "./model/essentials-rules";

interface EssentialsState {
  pins: TreeNode[];
  draggingTileId: number | null;
  load: () => Promise<void>;
  pin: (nodeId: number) => Promise<void>;
  unpin: (nodeId: number) => Promise<void>;
  move: (nodeId: number, index: number) => Promise<void>;
  setDraggingTile: (nodeId: number | null) => void;
}

function report(error: unknown) {
  useToastStore.getState().show(String(error));
}

export const useEssentialsStore = create<EssentialsState>((set, get) => ({
  pins: [],
  draggingTileId: null,

  load: async () => {
    try {
      set({ pins: await notes.listEssentials() });
    } catch (error) {
      report(error);
    }
  },

  pin: async (nodeId) => {
    const refusal = pinRefusal(get().pins, nodeId);
    if (refusal) return report(refusal);
    try {
      set({ pins: await notes.pinEssential(nodeId) });
    } catch (error) {
      report(error);
    }
  },

  unpin: async (nodeId) => {
    try {
      set({ pins: await notes.unpinEssential(nodeId) });
    } catch (error) {
      report(error);
    }
  },

  move: async (nodeId, index) => {
    try {
      set({ pins: await notes.moveEssential(nodeId, index) });
    } catch (error) {
      report(error);
    }
  },

  setDraggingTile: (nodeId) => set({ draggingTileId: nodeId }),
}));
