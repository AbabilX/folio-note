import { create } from "zustand";
import { fractionOf } from "../../components/liquid-fill";
import type { TreeNode } from "../../lib/types";
import { useTreeStore } from "../../stores/tree-store";
import { isAppHidden } from "../app-lock/lock-store";
import { sharePage } from "./document/share-page";
import { type LiveLink, type ShareDays, type SharePreview, shareApi } from "./model/share-api";
import { shareProblem } from "./model/share-problem";

export type ShareStep = "loading" | "ready" | "sending" | "changing";

interface ShareState {
  /** Whether this build can make links at all. */
  available: boolean;
  node: TreeNode | null;
  step: ShareStep;
  link: LiveLink | null;
  preview: SharePreview | null;
  days: ShareDays;
  progress: number | undefined;
  problem: string | null;
  loadAvailable: () => Promise<void>;
  open: (node: TreeNode) => Promise<void>;
  close: () => void;
  chooseDays: (days: ShareDays) => Promise<void>;
  send: () => Promise<void>;
  turnOff: () => Promise<void>;
  cancel: () => Promise<void>;
}

const CLOSED = { node: null, step: "loading", link: null, preview: null, days: 7, progress: undefined, problem: null } as const;

/** The page as it is in the tree now: it may have a new title or icon. */
const newest = (node: TreeNode) => useTreeStore.getState().nodes.find((item) => item.id === node.id) ?? node;

export const useShareStore = create<ShareState>((set, get) => {
  // Goes up when the panel opens or closes. An answer for an older one is dropped.
  let visit = 0;

  /** Runs one change of the link, and says what went wrong. */
  async function change(step: ShareStep, work: (node: TreeNode) => Promise<LiveLink | null>) {
    const { node } = get();
    if (!node || get().step !== "ready" || isAppHidden()) return;
    const asked = visit;
    set({ step, problem: null, progress: undefined });
    try {
      const link = await work(node);
      if (asked === visit) set({ link, days: link?.days === 15 ? 15 : 7 });
    } catch (problem) {
      if (asked !== visit) return;
      set({ problem: shareProblem(problem) });
      if (problem === "not_found") set({ link: null });
    } finally {
      if (asked === visit) set({ step: "ready", progress: undefined });
    }
  }

  async function sendPage(node: TreeNode): Promise<LiveLink> {
    const stop = await shareApi.onProgress(({ page_id, done, total }) => {
      if (page_id === node.id && get().step === "sending") set({ progress: fractionOf(done, total) });
    });
    try {
      const asked = visit;
      const page = await sharePage(newest(node));
      // Closed or locked while the page was put together: nothing may go out.
      if (asked !== visit || isAppHidden()) throw "cancelled";
      return await shareApi.send(node.id, newest(node).title, page, get().link ? null : get().days);
    } finally {
      stop();
    }
  }

  return {
    available: false,
    ...CLOSED,

    loadAvailable: async () => set({ available: (await shareApi.ready()).share }),

    open: async (node) => {
      const asked = ++visit;
      set({ ...CLOSED, node });
      try {
        const link = await shareApi.link(node.id);
        if (asked === visit) set({ link, days: link?.days === 15 ? 15 : 7 });
        const preview = await shareApi.preview(await sharePage(newest(node)));
        if (asked === visit) set({ preview });
      } catch (problem) {
        if (asked === visit) set({ problem: shareProblem(problem) });
      } finally {
        if (asked === visit) set({ step: "ready" });
      }
    },

    close: () => {
      if (get().step === "sending") void shareApi.cancel().catch(() => undefined);
      visit += 1;
      set(CLOSED);
    },

    chooseDays: async (days) => {
      if (get().step !== "ready" || days === get().days) return;
      if (!get().link) return set({ days });
      await change("changing", (node) => shareApi.setDays(node.id, days));
    },

    send: () => change("sending", sendPage),

    turnOff: () =>
      change("changing", async (node) => {
        await shareApi.turnOff(node.id);
        return null;
      }),

    cancel: () => shareApi.cancel(),
  };
});
