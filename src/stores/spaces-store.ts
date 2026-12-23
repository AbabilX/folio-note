import { create } from "zustand";
import { notes } from "../lib/api-notes";
import { reorderSpaces } from "../lib/space-order/space-order";
import type { Space } from "../lib/types";
import { useToastStore } from "./toast-store";
import { useTreeStore } from "./tree-store";

interface SpacesState {
  spaces: Space[];
  activeSpaceId: number | null;
  load: () => Promise<void>;
  refreshLive: () => Promise<void>;
  switchTo: (id: number) => void;
  step: (direction: 1 | -1) => void;
  create: (name: string, icon: string) => Promise<void>;
  update: (id: number, name: string, icon: string) => Promise<void>;
  move: (id: number, index: number) => Promise<void>;
  remove: (id: number) => Promise<void>;
}

export const useSpacesStore = create<SpacesState>((set, get) => ({
  spaces: [],
  activeSpaceId: null,

  load: async () => {
    const spaces = await notes.listSpaces();
    const current = get().activeSpaceId;
    const stillThere = spaces.some((space) => space.id === current);
    set({ spaces, activeSpaceId: stillThere ? current : (spaces[0]?.id ?? null) });
  },

  // Called when the database changed outside the app (an agent over MCP).
  refreshLive: async () => {
    const spaces = await notes.listSpaces();
    if (JSON.stringify(spaces) === JSON.stringify(get().spaces)) return;
    const current = get().activeSpaceId;
    const stillThere = spaces.some((space) => space.id === current);
    const activeSpaceId = stillThere ? current : (spaces[0]?.id ?? null);
    if (activeSpaceId !== current && activeSpaceId !== null) useTreeStore.getState().applyCached(activeSpaceId);
    set({ spaces, activeSpaceId });
  },

  switchTo: (id) => {
    useTreeStore.getState().applyCached(id);
    set({ activeSpaceId: id });
  },

  step: (direction) => {
    const { spaces, activeSpaceId } = get();
    const index = spaces.findIndex((space) => space.id === activeSpaceId);
    const next = spaces[index + direction];
    if (!next) return;
    useTreeStore.getState().applyCached(next.id);
    set({ activeSpaceId: next.id });
  },

  create: async (name, icon) => {
    try {
      const space = await notes.createSpace(name, icon);
      await get().load();
      set({ activeSpaceId: space.id });
    } catch (error) {
      useToastStore.getState().show(String(error));
    }
  },

  update: async (id, name, icon) => {
    try {
      await notes.updateSpace(id, name, icon);
      await get().load();
    } catch (error) {
      useToastStore.getState().show(String(error));
    }
  },

  move: async (id, index) => {
    const before = get().spaces;
    const reordered = reorderSpaces(before, id, index);
    if (reordered.every((space, position) => space.id === before[position].id)) return;
    set({ spaces: reordered });
    try {
      await notes.moveSpace(id, index);
    } catch (error) {
      useToastStore.getState().show(String(error));
      await get().load();
    }
  },

  remove: async (id) => {
    try {
      await notes.deleteSpace(id);
      await get().load();
    } catch (error) {
      useToastStore.getState().show(String(error));
    }
  },
}));
