import { create } from "zustand";
import { notes } from "../../../lib/api-notes";
import type { TreeNode } from "../../../lib/types";
import { useToastStore } from "../../../stores/toast-store";
import { reorder } from "./drag/sort-math";
import { pinRefusal } from "./model/essentials-rules";

interface EssentialsState {
  pins: TreeNode[];
  load: () => Promise<void>;
  pin: (nodeId: number) => Promise<void>;
  unpin: (nodeId: number) => Promise<void>;
  move: (nodeId: number, index: number) => Promise<void>;
}

function report(error: unknown) {
  useToastStore.getState().show(String(error));
}

export const useEssentialsStore = create<EssentialsState>((set, get) => ({
  pins: [],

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
    const before = get().pins;
    set({ pins: before.filter((pin) => pin.id !== nodeId) });
    try {
      set({ pins: await notes.unpinEssential(nodeId) });
    } catch (error) {
      set({ pins: before });
      report(error);
    }
  },

  move: async (nodeId, index) => {
    const before = get().pins;
    const from = before.findIndex((pin) => pin.id === nodeId);
    if (from === -1 || from === index) return;
    set({ pins: reorder(before, from, index) });
    try {
      set({ pins: await notes.moveEssential(nodeId, index) });
    } catch (error) {
      set({ pins: before });
      report(error);
    }
  },
}));
