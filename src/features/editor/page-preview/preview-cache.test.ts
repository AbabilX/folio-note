import { describe, expect, test } from "bun:test";
import { createPreviewCache } from "./preview-cache";

function setup() {
  const state = { tick: 1, reads: 0, fail: false };
  const cache = createPreviewCache(
    async (pageId: number) => {
      state.reads += 1;
      if (state.fail) throw new Error("gone");
      return `page ${pageId} v${state.reads}`;
    },
    () => state.tick,
  );
  return { state, cache };
}

describe("createPreviewCache", () => {
  test("reads a page once until the tick moves", async () => {
    const { state, cache } = setup();
    expect(await cache(1)).toBe("page 1 v1");
    expect(await cache(1)).toBe("page 1 v1");
    state.tick = 2;
    expect(await cache(1)).toBe("page 1 v2");
  });

  test("a failed read is tried again", async () => {
    const { state, cache } = setup();
    state.fail = true;
    await expect(cache(1)).rejects.toThrow("gone");
    state.fail = false;
    expect(await cache(1)).toBe("page 1 v2");
  });
});
