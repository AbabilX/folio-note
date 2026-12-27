import { create } from "zustand";
import { chatGptApi, type ChatGptStatus } from "./chatgpt-api";
import { signInProblem } from "./chatgpt-text";

const SIGNED_OUT: ChatGptStatus = { state: "signed_out", email: "", model: "", show_welcome: false };

interface ChatGptState {
  status: ChatGptStatus | null;
  step: "idle" | "waiting";
  problem: string | null;
  load: () => Promise<void>;
  /** True when somebody is signed in afterwards. */
  signIn: (another: boolean) => Promise<boolean>;
  signOut: () => Promise<{ reached_server: boolean }>;
  welcomeSeen: () => Promise<void>;
  setModel: (model: string) => Promise<void>;
}

export const createChatGptStore = () =>
  create<ChatGptState>((set, get) => {
    const load = async () => {
      const status = await chatGptApi.status().catch(() => get().status ?? SIGNED_OUT);
      set({ status });
    };

    return {
      status: null,
      step: "idle",
      problem: null,
      load,

      signIn: async (another) => {
        if (get().step !== "idle") return false;
        set({ step: "waiting", problem: null });
        try {
          set({ status: await chatGptApi.signIn(another) });
          return true;
        } catch (problem) {
          set({ problem: signInProblem(problem) });
          await load();
          return false;
        } finally {
          set({ step: "idle" });
        }
      },

      // Rust forgets the tokens first and tells OpenAI after, so nobody waits for a slow network.
      signOut: () => {
        const { status } = get();
        if (status) set({ status: { ...status, state: "signed_out", show_welcome: false }, problem: null });
        return chatGptApi.signOut();
      },

      welcomeSeen: async () => {
        const { status } = get();
        if (status) set({ status: { ...status, show_welcome: false } });
        await chatGptApi.welcomeSeen();
      },

      setModel: async (model) => set({ status: await chatGptApi.setModel(model) }),
    };
  });

export const useChatGptStore = createChatGptStore();
