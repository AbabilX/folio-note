import { describe, expect, test } from "bun:test";
import { flushPendingSaves, registerPendingSave } from "./pending-saves";

describe("pending saves", () => {
  test("flushes every registered editor until it leaves", async () => {
    let count = 0;
    const leave = registerPendingSave(async () => void (count += 1));
    await flushPendingSaves();
    leave();
    await flushPendingSaves();
    expect(count).toBe(1);
  });
});
