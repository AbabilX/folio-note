import { create } from "zustand";
import { fractionOf } from "../../components/liquid-fill";
import { updatesApi, type AvailableUpdate } from "./api";
import { manualCheckError, progressLabel } from "./model/update-text";

export type UpdateStatus = "idle" | "checking" | "up-to-date" | "available" | "downloading" | "ready" | "failed";

interface UpdateState {
  status: UpdateStatus;
  currentVersion: string;
  platform: string | null;
  update: AvailableUpdate | null;
  progress: string;
  fraction: number | undefined;
  message: string;
  installFailed: boolean;
  check: (quiet: boolean) => Promise<AvailableUpdate | null>;
  install: () => Promise<void>;
  restart: () => Promise<void>;
}

export const useUpdateStore = create<UpdateState>((set, get) => ({
  status: "idle",
  currentVersion: "",
  platform: null,
  update: null,
  progress: "",
  fraction: undefined,
  message: "",
  installFailed: false,

  check: async (quiet) => {
    if (["checking", "downloading", "ready"].includes(get().status)) return get().update;
    set({ status: "checking", message: "" });
    try {
      const result = await updatesApi.check();
      const status = result.update ? "available" : "up-to-date";
      set({ status, currentVersion: result.currentVersion, platform: result.platform, update: result.update });
      return result.update;
    } catch (error) {
      set({ status: quiet ? "idle" : "failed", message: quiet ? "" : manualCheckError(String(error)) });
      return null;
    }
  },

  install: async () => {
    set({ status: "downloading", progress: "", fraction: undefined, message: "", installFailed: false });
    const stopListening = await updatesApi.onProgress(({ downloaded, total }) =>
      set({ progress: progressLabel(downloaded, total), fraction: fractionOf(downloaded, total) }),
    );
    try {
      await updatesApi.install();
      set({ status: "ready" });
    } catch (error) {
      set({ status: "available", message: String(error), installFailed: true });
    } finally {
      stopListening();
    }
  },

  restart: async () => {
    try {
      await updatesApi.restart();
    } catch (error) {
      set({ message: String(error), installFailed: true });
    }
  },
}));
