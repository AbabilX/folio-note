import { create } from "zustand";
import { type AccountStatus, type SignedOut, accountApi } from "./model/account-api";
import { signInProblem } from "./model/sign-in-problem";

interface AccountState {
  status: AccountStatus | null;
  step: "idle" | "waiting";
  problem: string | null;
  start: () => Promise<void>;
  check: () => Promise<void>;
  signIn: () => Promise<void>;
  openAgain: () => Promise<void>;
  cancel: () => Promise<void>;
  signOut: () => Promise<SignedOut>;
  forget: () => Promise<void>;
}

const SIGNED_OUT: AccountStatus = { available: true, state: "signed_out", name: "", username: "", picture: null };

export const createAccountStore = () =>
  create<AccountState>((set, get) => {
    // Goes up with each change the person makes. An answer to an older question is dropped.
    let change = 0;
    let checking: Promise<void> | null = null;

    async function askServer() {
      const asked = change;
      const status = await accountApi.refresh().catch(() => null);
      if (status && asked === change) set({ status });
    }

    return {
      status: null,
      step: "idle",
      problem: null,

      start: async () => {
        set({ status: await accountApi.status() });
        await get().check();
      },

      check: async () => {
        if (get().status?.state !== "signed_in") return;
        checking ??= askServer().finally(() => (checking = null));
        await checking;
      },

      signIn: async () => {
        if (get().step !== "idle") return;
        change += 1;
        set({ step: "waiting", problem: null });
        try {
          set({ status: await accountApi.signIn() });
        } catch (problem) {
          set({ problem: signInProblem(problem) });
        } finally {
          set({ step: "idle" });
        }
      },

      openAgain: async () => void (await accountApi.openAgain()),
      cancel: () => accountApi.cancel(),

      // Rust forgets the sign-in first and tells the server after, so nobody waits for a slow network.
      signOut: () => {
        change += 1;
        set({ status: SIGNED_OUT, problem: null });
        return accountApi.signOut();
      },

      forget: async () => {
        change += 1;
        await accountApi.forget();
        set({ status: await accountApi.status() });
      },
    };
  });

export const useAccountStore = createAccountStore();
