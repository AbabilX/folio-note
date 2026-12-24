import { afterEach, beforeEach, describe, expect, spyOn, test } from "bun:test";
import { notes } from "../../../lib/api-notes";
import { tasks } from "../../../lib/api-tasks";
import type { TaskEntry } from "../../../lib/types";
import { useToastStore } from "../../../stores/toast-store";
import { registerPendingSave } from "../../editor/hooks/pending-saves";
import { useLiveSyncStore } from "../../live-sync/live-sync-store";
import { useTasksDataStore } from "./tasks-data-store";
import { entry, page } from "./test-entries";

const state = () => useTasksDataStore.getState();
const spies: { mockRestore: () => void }[] = [];
let stored: TaskEntry[] = [];
let calls: unknown[][] = [];

function stub<T extends object>(target: T, name: keyof T, run: (...args: any[]) => unknown) {
  spies.push(spyOn(target, name as never).mockImplementation(run as never));
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => (resolve = done));
  return { promise, resolve };
}

beforeEach(async () => {
  stored = [entry({ text: "Pay", date: "2026-12-30" })];
  calls = [];
  useTasksDataStore.setState({ entries: [], pending: {}, loadedSpace: undefined, error: null, lingerMs: 0 });
  stub(tasks, "list", async () => stored);
  stub(tasks, "setDone", async (...args) => void calls.push(["done", ...args]));
  stub(tasks, "setDate", async (...args) => void calls.push(["date", ...args]));
  stub(tasks, "add", async (...args) => void calls.push(["add", ...args]));
  stub(notes, "setPageProperties", async (...args) => void calls.push(["page", ...args]));
  await state().load(1);
});

afterEach(() => spies.splice(0).forEach((spy) => spy.mockRestore()));

describe("tasks data", () => {
  test("loads the list of a space", () => {
    expect(state().entries).toEqual(stored);
    expect(state().loadedSpace).toBe(1);
  });

  test("shows a tick at once, writes it and reloads", async () => {
    const before = useLiveSyncStore.getState().tick;
    const writing = state().setDone(state().entries[0], true);
    expect(state().pending["1:0"]).toEqual({ done: true });
    stored = [entry({ text: "Pay", done: true })];
    await writing;
    expect(calls).toEqual([["done", 1, 0, "Pay", true]]);
    expect(state().pending).toEqual({});
    expect(state().entries[0].done).toBe(true);
    expect(useLiveSyncStore.getState().tick).toBe(before + 1);
  });

  test("rolls back and says why when the write is refused", async () => {
    stub(tasks, "setDone", async () => Promise.reject("This page is locked in Folio Note"));
    await state().setDone(state().entries[0], true);
    expect(state().pending).toEqual({});
    expect(state().entries[0].done).toBe(false);
    expect(useToastStore.getState().message).toContain("locked");
  });

  test("ignores a second change while one is being written", async () => {
    const first = state().setDone(state().entries[0], true);
    const second = state().setDate(state().entries[0], null);
    await Promise.all([first, second]);
    expect(calls).toHaveLength(1);
  });

  test("a page entry changes through its properties", async () => {
    const pageEntry = entry({ page: page(7), index: null, text: "Page 7" });
    await state().setDone(pageEntry, true);
    await state().setDone(pageEntry, false);
    await state().setDate(pageEntry, null);
    expect(calls).toEqual([
      ["page", 7, { status: "done" }],
      ["page", 7, { status: "todo" }],
      ["page", 7, { date: null }],
    ]);
  });

  test("changes the date of a to-do", async () => {
    await state().setDate(state().entries[0], "2027-01-01");
    expect(calls).toEqual([["date", 1, 0, "Pay", "2027-01-01"]]);
  });

  test("adds a task and reports failure", async () => {
    expect(await state().add(1, "Milk", null)).toBe(true);
    expect(calls).toEqual([["add", 1, "Milk", null]]);
    stub(tasks, "add", async () => Promise.reject("No room"));
    expect(await state().add(1, "Milk", null)).toBe(false);
    expect(useToastStore.getState().message).toBe("No room");
  });

  test("typing that waits in an open page is saved before a task is added", async () => {
    const forget = registerPendingSave(async () => void calls.push(["saved typing"]));
    await state().add(1, "Milk", null);
    forget();
    expect(calls).toEqual([["saved typing"], ["add", 1, "Milk", null]]);
  });

  test("a slow answer for another space is dropped", async () => {
    const slow = deferred<TaskEntry[]>();
    stub(tasks, "list", (spaceId) => (spaceId === 2 ? slow.promise : Promise.resolve(stored)));
    const first = state().load(2);
    await state().load(null);
    slow.resolve([entry({ text: "wrong" })]);
    await first;
    expect(state().loadedSpace).toBeNull();
    expect(state().entries).toEqual(stored);
  });

  test("keeps the list and notes the error when loading fails", async () => {
    stub(tasks, "list", async () => Promise.reject("broken"));
    await state().load(1);
    expect(state().error).toBe("broken");
    expect(state().entries).toEqual(stored);
  });
});
