import { create } from "zustand";
import { notes } from "../../../lib/api-notes";
import { tasks } from "../../../lib/api-tasks";
import type { TaskEntry } from "../../../lib/types";
import { useToastStore } from "../../../stores/toast-store";
import { flushPendingSaves } from "../../editor/hooks/pending-saves";
import { useLiveSyncStore } from "../../live-sync/live-sync-store";
import { taskKey } from "./task-label";

export interface PendingChange {
  done?: boolean;
  date?: string | null;
}

interface TasksDataState {
  entries: TaskEntry[];
  pending: Record<string, PendingChange>;
  loadedSpace: number | null | undefined;
  error: string | null;
  lingerMs: number;
  load: (spaceId: number | null) => Promise<void>;
  setDone: (entry: TaskEntry, done: boolean) => Promise<void>;
  setDate: (entry: TaskEntry, date: string | null) => Promise<void>;
  add: (spaceId: number, text: string, date: string | null) => Promise<boolean>;
}

const TICK_LINGER_MS = 420;

let sent = 0;
let applied = 0;
let wanted: number | null = null;

export const useTasksDataStore = create<TasksDataState>((set, get) => {
  async function reloadEverywhere() {
    useLiveSyncStore.getState().bump();
    await get().load(wanted);
  }

  async function change(entry: TaskEntry, patch: PendingChange, write: () => Promise<unknown>, linger: number) {
    const key = taskKey(entry);
    if (get().pending[key]) return;
    set({ pending: { ...get().pending, [key]: patch } });
    try {
      await flushPendingSaves();
      await write();
      if (linger > 0) await new Promise((resolve) => setTimeout(resolve, linger));
    } catch (error) {
      useToastStore.getState().show(String(error));
    }
    await reloadEverywhere();
    const { [key]: _finished, ...rest } = get().pending;
    set({ pending: rest });
  }

  return {
    entries: [],
    pending: {},
    loadedSpace: undefined,
    error: null,
    lingerMs: TICK_LINGER_MS,

    load: async (spaceId) => {
      wanted = spaceId;
      const ticket = ++sent;
      const stale = () => ticket <= applied || spaceId !== wanted;
      try {
        const entries = await tasks.list(spaceId);
        if (stale()) return;
        applied = ticket;
        set({ entries, loadedSpace: spaceId, error: null });
      } catch (error) {
        if (!stale()) set({ error: String(error) });
      }
    },

    setDone: (entry, done) => {
      const { page, index, text } = entry;
      const write = () =>
        index === null ? notes.setPageProperties(page.id, { status: done ? "done" : "todo" }) : tasks.setDone(page.id, index, text, done);
      return change(entry, { done }, write, get().lingerMs);
    },

    setDate: (entry, date) => {
      const { page, index, text } = entry;
      const write = () => (index === null ? notes.setPageProperties(page.id, { date }) : tasks.setDate(page.id, index, text, date));
      return change(entry, { date }, write, 0);
    },

    add: async (spaceId, text, date) => {
      try {
        await flushPendingSaves();
        await tasks.add(spaceId, text, date);
      } catch (error) {
        useToastStore.getState().show(String(error));
        return false;
      }
      await reloadEverywhere();
      return true;
    },
  };
});
