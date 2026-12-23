import { create } from "zustand";
import { notes } from "../lib/api-notes";
import type { NodeKind, TreeNode } from "../lib/types";
import { useFileMapStore } from "./file-map-store";
import { usePanesStore } from "./panes-store";
import { useTasksPageStore } from "./tasks-page-store";
import { useToastStore } from "./toast-store";

interface TreeState {
  spaceId: number | null;
  nodes: TreeNode[];
  nodesBySpace: Record<number, TreeNode[]>;
  selectedId: number | null;
  targetId: number | null;
  openFolders: number[];
  renamingId: number | null;
  load: (spaceId: number) => Promise<void>;
  applyCached: (spaceId: number) => boolean;
  prefetch: (spaceId: number) => Promise<void>;
  syncLive: (spaceId: number, nodes: TreeNode[], selectedId: number | null, openFolders: number[]) => void;
  select: (id: number | null) => void;
  setTarget: (id: number | null) => void;
  toggleFolder: (id: number) => void;
  create: (parentId: number | null, kind: NodeKind, title: string) => Promise<TreeNode | null>;
  rename: (id: number, title: string, icon: string) => Promise<void>;
  move: (id: number, parentId: number | null, index: number) => Promise<void>;
  trash: (id: number) => Promise<void>;
  setFavorite: (id: number, favorite: boolean) => Promise<void>;
  duplicate: (id: number) => Promise<void>;
  setRenaming: (id: number | null) => void;
  replace: (node: TreeNode) => void;
  uploadFiles: (parentId: number | null, files: File[]) => Promise<void>;
}

let loadSeq = 0;

function subtreeIds(nodes: TreeNode[], rootId: number): number[] {
  const children = nodes.filter((node) => node.parent_id === rootId);
  return [rootId, ...children.flatMap((child) => subtreeIds(nodes, child.id))];
}

function report(error: unknown) {
  useToastStore.getState().show(String(error));
}

function replaceInList(nodes: TreeNode[], updated: TreeNode): TreeNode[] {
  return nodes.map((item) => (item.id === updated.id ? updated : item));
}

export const useTreeStore = create<TreeState>((set, get) => ({
  spaceId: null,
  nodes: [],
  nodesBySpace: {},
  selectedId: null,
  targetId: null,
  openFolders: [],
  renamingId: null,

  applyCached: (spaceId) => {
    const cached = get().nodesBySpace[spaceId];
    if (!cached) return false;
    if (get().spaceId !== spaceId) set({ spaceId, nodes: cached, selectedId: null, targetId: null });
    return true;
  },

  prefetch: async (spaceId) => {
    try {
      const nodes = await notes.listNodes(spaceId);
      set((state) => ({ nodesBySpace: { ...state.nodesBySpace, [spaceId]: nodes } }));
    } catch {
      return;
    }
  },

  syncLive: (spaceId, nodes, selectedId, openFolders) =>
    set((state) => ({
      nodes,
      nodesBySpace: { ...state.nodesBySpace, [spaceId]: nodes },
      selectedId,
      openFolders,
    })),

  load: async (spaceId) => {
    const token = ++loadSeq;
    const cached = get().nodesBySpace[spaceId];
    if (cached && get().spaceId !== spaceId) set({ spaceId, nodes: cached, selectedId: null, targetId: null });
    const nodes = await notes.listNodes(spaceId);
    set((state) => {
      const nodesBySpace = { ...state.nodesBySpace, [spaceId]: nodes };
      if (token !== loadSeq) return { nodesBySpace };
      if (state.spaceId !== spaceId) return { spaceId, nodes, nodesBySpace, selectedId: null, targetId: null };
      if (JSON.stringify(state.nodes) === JSON.stringify(nodes)) return { nodesBySpace };
      return { nodes, nodesBySpace };
    });
  },

  select: (id) => {
    if (id !== null && useFileMapStore.getState().open) useFileMapStore.getState().closeMap();
    if (id !== null) useTasksPageStore.getState().closeTasks();
    set({ selectedId: id, targetId: id });
  },
  setTarget: (id) => set({ targetId: id }),
  setRenaming: (id) => set({ renamingId: id }),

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
      if (kind === "page") get().select(node.id);
      else set({ targetId: node.id });
      return node;
    } catch (error) {
      report(error);
      return null;
    }
  },

  rename: async (id, title, icon) => {
    try { get().replace(await notes.renameNode(id, title, icon)); } catch (error) { report(error); }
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

  replace: (node) =>
    set((state) => {
      const cached = state.nodesBySpace[node.space_id];
      const nodesBySpace = cached ? { ...state.nodesBySpace, [node.space_id]: replaceInList(cached, node) } : state.nodesBySpace;
      return { nodes: replaceInList(state.nodes, node), nodesBySpace };
    }),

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
