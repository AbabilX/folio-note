import { create } from "zustand";
import { notes } from "../lib/api-notes";
import type { NodeKind, TreeNode } from "../lib/types";
import { usePanesStore } from "./panes-store";
import { useToastStore } from "./toast-store";

interface TreeState {
  spaceId: number | null;
  nodes: TreeNode[];
  selectedId: number | null;
  targetId: number | null;
  openFolders: number[];
  load: (spaceId: number) => Promise<void>;
  select: (id: number | null) => void;
  setTarget: (id: number | null) => void;
  toggleFolder: (id: number) => void;
  create: (parentId: number | null, kind: NodeKind, title: string) => Promise<TreeNode | null>;
  rename: (id: number, title: string, icon: string) => Promise<void>;
  move: (id: number, parentId: number | null, index: number) => Promise<void>;
  trash: (id: number) => Promise<void>;
  setFavorite: (id: number, favorite: boolean) => Promise<void>;
  duplicate: (id: number) => Promise<void>;
  renamingId: number | null;
  setRenaming: (id: number | null) => void;
  replace: (node: TreeNode) => void;
  uploadFiles: (parentId: number | null, files: File[]) => Promise<void>;
}

function subtreeIds(nodes: TreeNode[], rootId: number): number[] {
  const children = nodes.filter((node) => node.parent_id === rootId);
  return [rootId, ...children.flatMap((child) => subtreeIds(nodes, child.id))];
}

function report(error: unknown) {
  useToastStore.getState().show(String(error));
}

export const useTreeStore = create<TreeState>((set, get) => ({
  spaceId: null,
  nodes: [],
  selectedId: null,
  targetId: null,
  openFolders: [],
  renamingId: null,

  load: async (spaceId) => {
    const nodes = await notes.listNodes(spaceId);
    const changedSpace = get().spaceId !== spaceId;
    if (changedSpace) set({ spaceId, nodes, selectedId: null, targetId: null });
    else set({ nodes });
  },

  select: (id) => set({ selectedId: id, targetId: id }),

  setTarget: (id) => set({ targetId: id }),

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
      set(kind === "page" ? { selectedId: node.id, targetId: node.id } : { targetId: node.id });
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

  trash: async (id) => {
    const spaceId = get().spaceId;
    if (spaceId === null) return;
    const gone = subtreeIds(get().nodes, id);
    try {
      await notes.trashNode(id);
      for (const nodeId of gone) usePanesStore.getState().closePage(nodeId);
      if (gone.includes(get().selectedId ?? -1)) set({ selectedId: null });
      await get().load(spaceId);
    } catch (error) {
      report(error);
    }
  },

  setFavorite: async (id, favorite) => {
    try {
      get().replace(await notes.setFavorite(id, favorite));
    } catch (error) {
      report(error);
    }
  },

  duplicate: async (id) => {
    const spaceId = get().spaceId;
    if (spaceId === null) return;
    try {
      const copy = await notes.duplicateNode(id);
      await get().load(spaceId);
      if (copy.kind === "page") set({ selectedId: copy.id });
    } catch (error) {
      report(error);
    }
  },

  setRenaming: (id) => set({ renamingId: id }),

  replace: (node) => set({ nodes: get().nodes.map((item) => (item.id === node.id ? node : item)) }),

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
