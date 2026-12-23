import { describe, expect, test } from "bun:test";
import type { KeyboardEvent } from "react";
import { runHooks } from "../../../../lib/testing/hook-runner";
import { toPlainNumber } from "../../model/number-text";
import { useInlineDraft } from "./use-inline-draft";

function setup(initial: string, draft: string | null = null, multiline = false) {
  const log: string[] = [];
  const render = runHooks(() =>
    useInlineDraft({
      initial,
      draft,
      multiline,
      parse: toPlainNumber,
      refusal: "Enter a number.",
      onRefuse: (message) => log.push(`refuse ${message}`),
      onSave: (value) => log.push(`save ${value}`),
      onDone: (step) => log.push(`done ${step}`),
    }),
  );
  const press = (key: string, more = {}) => {
    const nativeEvent = { isComposing: false, keyCode: 0, ...more };
    render().handleKeys({ key, shiftKey: false, ...more, nativeEvent, preventDefault: () => log.push("handled"), stopPropagation: () => undefined } as unknown as KeyboardEvent);
  };
  render();
  return { log, render, press };
}

describe("a value typed in the cell", () => {
  test("Enter saves and moves down, Tab moves sideways", () => {
    const { log, render, press } = setup("5");
    render().type("12");
    press("Enter");
    expect(log).toEqual(["handled", "save 12", "done down"]);
    const other = setup("5", "7");
    other.press("Tab", { shiftKey: true });
    expect(other.log).toEqual(["handled", "save 7", "done left"]);
  });

  test("an unchanged value is not saved again", () => {
    const { log, press } = setup("5");
    press("Enter");
    expect(log).toEqual(["handled", "done down"]);
  });

  test("Escape leaves the old value, also when the field loses focus after it", () => {
    const { log, render, press } = setup("5");
    render().type("12");
    press("Escape");
    render().leave();
    expect(log).toEqual(["handled", "done stay"]);
  });

  test("a refused value keeps the editor open on Enter and is dropped on leaving", () => {
    const { log, render, press } = setup("5");
    render().type("many");
    press("Enter");
    expect(render().refused).toBe(true);
    render().leave();
    expect(log).toEqual(["handled", "refuse Enter a number.", "refuse Enter a number.", "done leave"]);
  });

  test("leaving saves once", () => {
    const { log, render } = setup("5");
    render().type("");
    render().leave();
    render().leave();
    expect(log).toEqual(["save null", "done leave"]);
  });

  test("Shift+Enter is a new line only where lines are allowed, and an input method keeps Enter", () => {
    const lines = setup("5", null, true);
    lines.press("Enter", { shiftKey: true });
    lines.press("Enter", { isComposing: true });
    expect(lines.log).toEqual([]);
    const line = setup("5");
    line.press("Enter", { shiftKey: true });
    expect(line.log).toEqual(["handled", "done down"]);
  });
});
