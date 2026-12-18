import { create } from "zustand";
import { addProblem, type PromptAttachment } from "../features/agent-panel/model/attachments";

interface AgentAttachmentsState {
  items: PromptAttachment[];
  add: (item: PromptAttachment) => string | null;
  remove: (id: string) => void;
  clear: () => void;
}

export const useAgentAttachmentsStore = create<AgentAttachmentsState>((set, get) => ({
  items: [],
  add: (item) => {
    const problem = addProblem(get().items, item);
    if (!problem) set({ items: [...get().items, item] });
    return problem;
  },
  remove: (id) => set({ items: get().items.filter((item) => item.id !== id) }),
  clear: () => set({ items: [] }),
}));
