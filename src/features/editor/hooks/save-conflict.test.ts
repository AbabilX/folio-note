import { describe, expect, test } from "bun:test";
import { createSaveScheduler, hasUnsavedChanges, type SaveResult } from "./save-scheduler";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function setup(results: (SaveResult | Error)[]) {
  const saved: string[] = [];
  const statuses: string[] = [];
  const scheduler = createSaveScheduler({
    delay: 5,
    save: async (content) => {
      const result = results.shift() ?? "saved";
      if (result instanceof Error) throw result;
      if (result === "saved") saved.push(content);
      return result;
    },
    onStatus: (status) => statuses.push(status),
  });
  return { saved, statuses, scheduler };
}

describe("a save that meets newer text", () => {
  test("reports a conflict that counts as unsaved", async () => {
    const { saved, statuses, scheduler } = setup(["conflict"]);
    scheduler.schedule("mine");
    await scheduler.flush();
    expect(saved).toEqual([]);
    expect(statuses.at(-1)).toBe("conflict");
    expect(hasUnsavedChanges("conflict")).toBe(true);
    expect(hasUnsavedChanges("saved")).toBe(false);
  });

  test("keeps the typed text so closing the page still saves it", async () => {
    const { saved, scheduler } = setup(["conflict"]);
    scheduler.schedule("mine");
    await scheduler.flush();
    await scheduler.flush();
    expect(saved).toEqual(["mine"]);
  });

  test("a failed save keeps the typed text too", async () => {
    const { saved, scheduler } = setup([new Error("disk full")]);
    scheduler.schedule("mine");
    await scheduler.flush();
    await scheduler.flush();
    expect(saved).toEqual(["mine"]);
  });

  test("does not retry by itself", async () => {
    const { saved, scheduler } = setup(["conflict"]);
    scheduler.schedule("mine");
    await wait(40);
    expect(saved).toEqual([]);
  });

  test("taking the newer text drops the typed text", async () => {
    const { saved, statuses, scheduler } = setup(["conflict"]);
    scheduler.schedule("mine");
    await scheduler.flush();
    scheduler.adopt("theirs");
    await scheduler.flush();
    expect(saved).toEqual([]);
    expect(statuses.at(-1)).toBe("saved");
    scheduler.schedule("theirs");
    await scheduler.flush();
    expect(saved).toEqual([]);
  });

  test("taking the newer text cancels a save that is still waiting", async () => {
    const { saved, scheduler } = setup([]);
    scheduler.schedule("mine");
    scheduler.adopt("theirs");
    await wait(40);
    expect(saved).toEqual([]);
  });

  test("newer typing during a refused save is the text that is kept", async () => {
    const saved: string[] = [];
    let finish: (result: SaveResult) => void = () => {};
    const scheduler = createSaveScheduler({
      delay: 1000,
      save: (content) => {
        saved.push(content);
        return new Promise<SaveResult>((resolve) => (finish = resolve));
      },
      onStatus: () => {},
    });
    scheduler.schedule("first");
    const running = scheduler.flush();
    scheduler.schedule("second");
    finish("conflict");
    await running;
    const closing = scheduler.flush();
    finish("saved");
    await closing;
    expect(saved).toEqual(["first", "second"]);
  });
});
