import { describe, expect, test } from "bun:test";
import { createSaveScheduler, type SaveResult } from "./save-scheduler";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function setup() {
  const saved: string[] = [];
  const statuses: string[] = [];
  const scheduler = createSaveScheduler({
    delay: 20,
    save: async (content) => {
      saved.push(content);
      return "saved";
    },
    onStatus: (status) => statuses.push(status),
  });
  return { saved, statuses, scheduler };
}

describe("createSaveScheduler", () => {
  test("saves only the latest content after the delay", async () => {
    const { saved, scheduler } = setup();
    scheduler.schedule("a");
    scheduler.schedule("ab");
    expect(saved).toEqual([]);
    await wait(40);
    expect(saved).toEqual(["ab"]);
  });

  test("flush saves at once and cancels the timer", async () => {
    const { saved, scheduler } = setup();
    scheduler.schedule("x");
    await scheduler.flush();
    await wait(40);
    expect(saved).toEqual(["x"]);
  });

  test("flush with nothing pending saves nothing", async () => {
    const { saved, scheduler } = setup();
    await scheduler.flush();
    expect(saved).toEqual([]);
  });

  test("reports saving then saved", async () => {
    const { statuses, scheduler } = setup();
    scheduler.schedule("x");
    await scheduler.flush();
    expect(statuses).toEqual(["pending", "saving", "saved"]);
  });

  test("reports error when save fails", async () => {
    const statuses: string[] = [];
    const scheduler = createSaveScheduler({
      delay: 10,
      save: async () => {
        throw new Error("disk full");
      },
      onStatus: (status) => statuses.push(status),
    });
    scheduler.schedule("x");
    await scheduler.flush();
    expect(statuses.at(-1)).toBe("error");
  });
});

describe("createSaveScheduler unchanged content", () => {
  test("content equal to what was loaded is never saved", async () => {
    const { saved, statuses, scheduler } = setup();
    scheduler.remember("loaded");
    scheduler.schedule("loaded");
    await scheduler.flush();
    expect(saved).toEqual([]);
    expect(statuses).toEqual([]);
  });

  test("a real edit is saved, and repeating the saved content is not", async () => {
    const { saved, scheduler } = setup();
    scheduler.remember("loaded");
    scheduler.schedule("edited");
    await scheduler.flush();
    scheduler.schedule("edited");
    await scheduler.flush();
    expect(saved).toEqual(["edited"]);
  });

  test("going back to the loaded content after an edit is still saved", async () => {
    const { saved, scheduler } = setup();
    scheduler.remember("loaded");
    scheduler.schedule("edited");
    await scheduler.flush();
    scheduler.schedule("loaded");
    await scheduler.flush();
    expect(saved).toEqual(["edited", "loaded"]);
  });
});

test("going back to the loaded content while a save is running is still saved", async () => {
  const saved: string[] = [];
  let finishSave = () => {};
  const scheduler = createSaveScheduler({
    delay: 5,
    save: (content) => new Promise<SaveResult>((resolve) => {
      saved.push(content);
      finishSave = () => resolve("saved");
    }),
    onStatus: () => {},
  });
  scheduler.remember("loaded");
  scheduler.schedule("edited");
  const running = scheduler.flush();
  scheduler.schedule("loaded");
  finishSave();
  await running;
  await wait(20);
  finishSave();
  expect(saved).toEqual(["edited", "loaded"]);
});
