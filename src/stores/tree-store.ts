import { create } from "zustand";
import { notes } from "../lib/api-notes";
import type { NodeKind, TreeNode } from "../lib/types";
import { useToastStore } from "./toast-store";

interface TreeState {
  spaceId: number | null;
  nodes: TreeNode[];
  selectedId: number | null;
  openFolders: number[];
  load: (spaceId: number) => Promise<void>;
  select: (id: number | null) => void;
  toggleFolder: (id: number) => void;
  create: (parentId: number | null, kind: NodeKind, title: string) => Promise<TreeNode | null>;
  rename: (id: number, title: string, icon: string) => Promise<void>;
  move: (id: number, parentId: number | null, index: number) => Promise<void>;
  remove: (id: number) => Promise<void>;
  uploadFiles: (parentId: number | null, files: File[]) => Promise<void>;
}

function report(error: unknown) {
  useToastStore.getState().show(String(error));
}

export const useTreeStore = create<TreeState>((set, get) => ({
  spaceId: null,
  nodes: [],
  selectedId: null,
  openFolders: [],

  load: async (spaceId) => {
    const nodes = await notes.listNodes(spaceId);
    const changedSpace = get().spaceId !== spaceId;
    set({ spaceId, nodes, selectedId: changedSpace ? null : get().selectedId });
  },

  select: (id) => set({ selectedId: id }),

  toggleFolder: (id) => {
    const open = get().openFolders;
    set({ openFolders: open.includes(id) ? open.filter((item) => item !== id) : [...open, id] });
  },

  create: async (parentId, kind, title) => {
    const spaceId = get().spaceId;
    if (spaceId === null) return null;
    try {
      const node = await notes.createNode(spaceId, parentId, kind, title);
      if (parentId !== null && !get().openFolders.includes(parentId)) get().toggleFolder(parentId);
      await get().load(spaceId);
      if (kind === "page") set({ selectedId: node.id });
      return node;
    } catch (error) {
      report(error);
      return null;
    }
  },

  rename: async (id, title, icon) => {
    try {
      const node = await notes.renameNode(id, title, icon);
      set({ nodes: get().nodes.map((item) => (item.id === id ? node : item)) });
    } catch (error) {
      report(error);
    }
  },

  move: async (id, parentId, index) => {
    const spaceId = get().spaceId;
    if (spaceId === null) return;
    try {
      await notes.moveNode(id, parentId, index);
    } catch (error) {
      report(error);
    }
    await get().load(spaceId);
  },

  remove: async (id) => {
    const spaceId = get().spaceId;
    if (spaceId === null) return;
    try {
      await notes.deleteNode(id);
      if (get().selectedId === id) set({ selectedId: null });
      await get().load(spaceId);
    } catch (error) {
      report(error);
    }
  },

  uploadFiles: async (parentId, files) => {
    const spaceId = get().spaceId;
    if (spaceId === null) return;
    for (const file of files) {
      try {
        const attachment = await notes.saveAttachment(file);
        await notes.createNode(spaceId, parentId, "file", attachment.name, attachment.id);
      } catch (error) {
        report(error);
      }
    }
    await get().load(spaceId);
  },
}));
