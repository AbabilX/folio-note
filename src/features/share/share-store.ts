import { create } from "zustand";
import { fractionOf } from "../../components/liquid-fill";
import type { TreeNode } from "../../lib/types";
import { useTreeStore } from "../../stores/tree-store";
import { isAppHidden } from "../app-lock/lock-store";
import { folderProblem, hasSameItems, type FolderContents } from "./document/folder-items";
import { buildFolder, readFolder } from "./document/share-folder";
import { sharePage } from "./document/share-page";
import { type LiveLink, type ShareContent, type ShareDays, type SharePreview, shareApi } from "./model/share-api";
import { shareProblem } from "./model/share-problem";

export type ShareStep = "loading" | "ready" | "sending" | "changing";

interface ShareState {
  /** Whether this build can make links at all. */
  available: boolean;
  node: TreeNode | null;
  step: ShareStep;
  link: LiveLink | null;
  /** What a shared folder holds. Null for a page, and until the folder is read. */
  folder: FolderContents | null;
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

const CLOSED = { node: null, step: "loading", link: null, folder: null, preview: null, days: 7, progress: undefined, problem: null } as const;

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
      set({ problem: shareProblem(problem, node.kind === "folder") });
      if (problem === "not_found") set({ link: null });
    } finally {
      if (asked === visit) set({ step: "ready", progress: undefined });
    }
  }

  /** Closed or locked while something was put together: nothing may go out. */
  function stopIfLeft(asked: number) {
    if (asked !== visit || isAppHidden()) throw "cancelled";
  }

  /** Reads the folder again and shows what it holds now. */
  async function lookIntoFolder(node: TreeNode, asked: number) {
    const contents = await readFolder(node);
    if (asked === visit) set({ folder: contents });
    return contents;
  }

  /** What goes out, from the newest stored text. */
  async function gather(node: TreeNode): Promise<{ title: string; content: ShareContent }> {
    const asked = visit;
    if (node.kind !== "folder") {
      const page = await sharePage(newest(node));
      stopIfLeft(asked);
      return { title: newest(node).title, content: { page } };
    }
    const listed = get().folder;
    const contents = await lookIntoFolder(node, asked);
    stopIfLeft(asked);
    const folder = await buildFolder(contents);
    stopIfLeft(asked);
    // An agent or another window can add a page while the dialog is open. Nobody agreed to send that one yet.
    if (!hasSameItems(listed, contents)) {
      const found = await shareApi.preview({ folder });
      if (asked === visit) set({ preview: found });
      throw "folder_changed";
    }
    return { title: contents.folder.title, content: { folder } };
  }

  async function sendNode(node: TreeNode): Promise<LiveLink> {
    const stop = await shareApi.onProgress(({ page_id, done, total }) => {
      if (page_id === node.id && get().step === "sending") set({ progress: fractionOf(done, total) });
    });
    try {
      const { title, content } = await gather(node);
      return await shareApi.send(node.id, title, content, get().link ? null : get().days);
    } finally {
      stop();
    }
  }

  /** What the dialog shows before anything is sent. A folder that does not fit is not read further. */
  async function preview(node: TreeNode, asked: number) {
    let content: ShareContent;
    if (node.kind === "folder") {
      const contents = await lookIntoFolder(node, asked);
      if (asked !== visit || folderProblem(contents.items.length)) return;
      content = { folder: await buildFolder(contents) };
    } else {
      content = { page: await sharePage(newest(node)) };
    }
    const found = await shareApi.preview(content);
    if (asked === visit) set({ preview: found });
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
        await preview(node, asked);
      } catch (problem) {
        if (asked === visit) set({ problem: shareProblem(problem, node.kind === "folder") });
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

    send: () => change("sending", sendNode),

    turnOff: () =>
      change("changing", async (node) => {
        await shareApi.turnOff(node.id);
        return null;
      }),

    cancel: () => shareApi.cancel(),
  };
});
