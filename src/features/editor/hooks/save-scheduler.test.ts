import { describe, expect, test } from "bun:test";
import { createSaveScheduler } from "./save-scheduler";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function setup() {
  const saved: string[] = [];
  const statuses: string[] = [];
  const scheduler = createSaveScheduler({
    delay: 20,
    save: async (content) => {
      saved.push(content);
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
