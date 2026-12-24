import { describe, expect, test } from "bun:test";
import { createHoverIntent } from "./hover-intent";

function setup() {
  const shown: (string | null)[] = [];
  const waiting = new Map<number, () => void>();
  let next = 0;
  let waited = 0;
  const intent = createHoverIntent<string>({
    show: (target) => shown.push(target),
    later: (run, delay) => {
      waited = delay;
      waiting.set((next += 1), run);
      return next;
    },
    cancel: (id) => waiting.delete(id as number),
  });
  const elapse = () => {
    const runs = [...waiting.values()];
    waiting.clear();
    runs.forEach((run) => run());
  };
  return { intent, shown, elapse, delay: () => waited };
}

describe("createHoverIntent", () => {
  test("shows after resting 350 ms", () => {
    const { intent, shown, elapse, delay } = setup();
    intent.enter("a");
    expect(shown).toEqual([]);
    expect(delay()).toBe(350);
    elapse();
    expect(shown).toEqual(["a"]);
  });

  test("moving inside the same target does not restart or repeat", () => {
    const { intent, shown, elapse } = setup();
    intent.enter("a");
    intent.enter("a");
    elapse();
    intent.enter("a");
    elapse();
    expect(shown).toEqual(["a"]);
  });

  test("leaving early shows nothing, leaving later hides", () => {
    const { intent, shown, elapse } = setup();
    intent.enter("a");
    intent.leave();
    elapse();
    expect(shown).toEqual([]);
    intent.enter("a");
    elapse();
    intent.leave();
    expect(shown).toEqual(["a", null]);
  });

  test("after a dismiss the same target stays quiet until it is left", () => {
    const { intent, shown, elapse } = setup();
    intent.enter("a");
    elapse();
    intent.dismiss();
    intent.enter("a");
    elapse();
    expect(shown).toEqual(["a", null]);
    intent.leave();
    intent.enter("a");
    elapse();
    expect(shown).toEqual(["a", null, "a"]);
  });
});
