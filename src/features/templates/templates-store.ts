import { create } from "zustand";
import { notes } from "../../lib/api-notes";
import type { TreeNode } from "../../lib/types";
import { useToastStore } from "../../stores/toast-store";
import { isTemplate } from "./model/template-list";

interface TemplatesState {
  templates: TreeNode[];
  load: () => Promise<void>;
  toggle: (node: TreeNode) => Promise<void>;
  addStarters: (spaceId: number) => Promise<void>;
}

function report(error: unknown) {
  useToastStore.getState().show(String(error));
}

export const useTemplatesStore = create<TemplatesState>((set, get) => ({
  templates: [],

  load: async () => {
    try {
      set({ templates: await notes.listTemplates() });
    } catch (error) {
      report(error);
    }
  },

  toggle: async (node) => {
    const turnOn = !isTemplate(get().templates, node.id);
    try {
      set({ templates: await notes.setTemplate(node.id, turnOn) });
      useToastStore.getState().show(turnOn ? `“${node.title}” is now a template` : `“${node.title}” is a normal page again`);
    } catch (error) {
      report(error);
    }
  },

  addStarters: async (spaceId) => {
    try {
      set({ templates: await notes.addStarterTemplates(spaceId) });
    } catch (error) {
      report(error);
    }
  },
}));
