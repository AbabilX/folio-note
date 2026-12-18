import { create } from "zustand";
import { lockApi } from "./model/lock-api";

export type Gate = "checking" | "locked" | "open" | "failed";

interface LockState {
  gate: Gate;
  enabled: boolean;
  appMounted: boolean;
  problem: string;
  check: () => Promise<void>;
  unlock: () => void;
  lockNow: () => boolean;
  setEnabled: (enabled: boolean) => void;
}

export const useLockStore = create<LockState>((set, get) => ({
  gate: "checking",
  enabled: false,
  appMounted: false,
  problem: "",
  check: async () => {
    try {
      const status = await lockApi.status();
      set({ enabled: status.enabled, gate: status.enabled ? "locked" : "open", appMounted: !status.enabled });
    } catch (error) {
      set({ gate: "failed", problem: String(error) });
    }
  },
  unlock: () => set({ gate: "open", appMounted: true }),
  lockNow: () => {
    if (!get().enabled || get().gate !== "open") return false;
    set({ gate: "locked" });
    return true;
  },
  setEnabled: (enabled) => set({ enabled }),
}));

export function isAppHidden(): boolean {
  return useLockStore.getState().gate !== "open";
}
