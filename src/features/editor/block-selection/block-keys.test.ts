import { describe, expect, test } from "bun:test";
import type { JSONContent } from "@tiptap/core";
import type { EditorView } from "@tiptap/pm/view";
import { TextSelection, type EditorState } from "@tiptap/pm/state";
import { undo } from "@tiptap/pm/history";
import { pickedRange } from "./block-selection-plugin";
import { bullets, columns, draw, fakeView, image, liveState, paragraph, sampleTable, textStart, toggle } from "./sample-blocks";
import { IS_MAC } from "../../../lib/shortcuts/platform";

const MOD = IS_MAC ? { metaKey: true } : { ctrlKey: true };

function keyEvent(name: string): KeyboardEvent {
  const parts = name.split("+");
  const key = parts.pop()!;
  const letter = /^[a-z]$/i.test(key);
  return {
    key,
    code: letter ? `Key${key.toUpperCase()}` : key,
    keyCode: 0,
    metaKey: false,
    ctrlKey: false,
    altKey: false,
    shiftKey: parts.includes("Shift"),
    ...(parts.includes("Mod") ? MOD : {}),
    preventDefault() {},
  } as unknown as KeyboardEvent;
}

function open(blocks: JSONContent[], cursorIn: string, editable = true) {
  const state = liveState(...blocks);
  const cursor = cursorIn ? textStart(state.doc, cursorIn) + 1 : 1;
  const view = { ...fakeView(state.apply(state.tr.setSelection(TextSelection.create(state.doc, cursor)))), editable };
  view.dispatch = (tr) => void (view.state = view.state.apply(tr));
  const handled: boolean[] = [];
  const press = (...names: string[]) => {
    for (const name of names) {
      const event = keyEvent(name);
      const plugins = view.state.plugins;
      const run = editable
        ? plugins.some((plugin) => plugin.props.handleKeyDown?.call(plugin, view as unknown as EditorView, event))
        : plugins.some((plugin) => plugin.props.handleDOMEvents?.keydown?.call(plugin, view as unknown as EditorView, event));
      handled.push(Boolean(run));
    }
    return screen(view.state);
  };
  return { view, press, handled };
}

const screen = (state: EditorState) => `${draw(state.doc)} | ${pickedRange(state)?.nodes.map(draw).join(" ") ?? "typing"}`;

describe("Escape and what follows", () => {
  test("picks the block of the cursor, Enter goes back to its end", () => {
    const page = open([paragraph("one"), paragraph("দুই")], "দুই");
    expect(page.press("Escape")).toBe("one দুই | দুই");
    expect(page.press("Enter")).toBe("one দুই | typing");
    expect(page.view.state.selection.$from.parentOffset).toBe(3);
  });

  test("a second Escape goes out one level, then lets go", () => {
    const page = open([toggle("t", paragraph("x"))], "x");
    expect(page.press("Escape", "Escape")).toBe("T:t{x} | T:t{x}");
    expect(page.press("Escape")).toBe("T:t{x} | typing");
  });

  test("arrows, Shift and select all", () => {
    const page = open([paragraph("a"), paragraph("b"), paragraph("c")], "a");
    expect(page.press("Escape", "ArrowDown")).toBe("a b c | b");
    expect(page.press("Shift+ArrowDown")).toBe("a b c | b c");
    expect(page.press("Mod+a")).toBe("a b c | a b c");
    expect(page.press("ArrowDown", "ArrowDown")).toBe("a b c | c");
  });

  test("a selected text over several blocks picks all of them and stops being selected", () => {
    const page = open([paragraph("a"), paragraph("b"), paragraph("c")], "a");
    page.view.dispatch(page.view.state.tr.setSelection(TextSelection.create(page.view.state.doc, 1, 5)));
    expect(page.press("Escape")).toBe("a b c | a b");
    expect(page.view.state.selection.empty).toBe(true);
  });

  test("on an empty page", () => {
    expect(open([paragraph()], "").press("Escape", "Mod+Shift+ArrowUp", "Backspace")).toBe("_ | _");
  });
});

describe("changing picked blocks from the keyboard", () => {
  test("Backspace removes, and again", () => {
    const page = open([paragraph("a"), sampleTable(), paragraph("c")], "h1");
    expect(page.press("Escape", "Backspace")).toBe("a c | c");
    expect(page.press("Delete", "Backspace")).toBe("_ | _");
  });

  test("duplicate, move and undo", () => {
    const page = open([paragraph("a"), image("i"), paragraph("c")], "c");
    expect(page.press("Escape", "Mod+d")).toBe("a image:i c c | c");
    expect(page.press("Mod+Shift+ArrowUp")).toBe("a image:i c c | c");
    expect(page.press("Mod+Shift+ArrowUp")).toBe("a c image:i c | c");
    for (let step = 0; step < 3; step++) undo(page.view.state, page.view.dispatch);
    expect(screen(page.view.state)).toBe("a image:i c | c");
  });

  test("Tab moves items in and out, and does nothing on plain blocks", () => {
    const page = open([bullets("a", "b"), paragraph("p")], "b");
    expect(page.press("Escape", "Tab")).toBe("-[a{-[b]}] p | b");
    expect(page.press("Shift+Tab")).toBe("-[a, b] p | b");
    expect(page.press("ArrowDown", "Tab")).toBe("-[a, b] p | p");
    expect(page.handled.every(Boolean)).toBe(true);
  });

  test("a letter changes nothing by itself and puts the cursor in the text", () => {
    const page = open([paragraph("abc"), paragraph("d")], "abc");
    expect(page.press("Escape", "ক")).toBe("abc d | typing");
    expect(page.handled[1]).toBe(false);
    expect(page.view.state.selection.$from.parentOffset).toBe(3);
  });

  test("a letter on a picture gets its own line", () => {
    const page = open([paragraph("a"), image("i")], "a");
    expect(page.press("Escape", "ArrowDown", "k")).toBe("a image:i _ | typing");
    expect(page.view.state.selection.$from.parent.type.name).toBe("paragraph");
  });
});

describe("moving a block while typing", () => {
  test("moves the current block and keeps typing", () => {
    const page = open([paragraph("a"), bullets("b", "c")], "c");
    expect(page.press("Mod+Shift+ArrowUp")).toBe("a -[c, b] | typing");
    expect(page.press("Mod+Shift+ArrowUp")).toBe("-[c] a -[b] | typing");
    expect(page.view.state.selection.$from.parent.textContent).toBe("c");
    expect(page.press("Mod+Shift+ArrowUp")).toBe("-[c] a -[b] | typing");
    expect(page.handled).toEqual([true, true, true]);
  });

  test("Mod+D, Tab and arrows keep their usual meaning in text", () => {
    const page = open([paragraph("a"), paragraph("b")], "a");
    expect(page.press("Mod+d")).toBe("a b | typing");
    expect(page.handled).toEqual([false]);
  });
});

describe("a locked page", () => {
  const locked = () => open([paragraph("a"), columns([paragraph("l")], [paragraph("r")])], "a", false);

  test("can be picked with the keyboard", () => {
    expect(locked().press("Escape", "ArrowDown", "Shift+ArrowDown")).toBe("a C{l|r} | C{l|r}");
  });

  test("is never changed", () => {
    const page = locked();
    for (const key of ["Mod+Shift+ArrowDown", "Escape", "Backspace", "Mod+d", "Mod+Shift+ArrowDown", "Tab"]) page.press(key);
    expect(screen(page.view.state)).toBe("a C{l|r} | a");
    expect(page.press("k")).toBe("a C{l|r} | a");
    expect(page.press("Enter")).toBe("a C{l|r} | typing");
  });
});
