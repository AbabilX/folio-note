import { describe, expect, test } from "bun:test";
import type { EditorView } from "@tiptap/pm/view";
import { blockAttributes, blockDomEvents } from "./block-dom-events";
import { pickedRange, showPick } from "./block-selection-plugin";
import { bullets, draw, fakeView, headlessEditor, liveState, paragraph, pickOf, todos } from "./sample-blocks";
import { markdownOfBlocks } from "./copy-blocks";
import { blockRange } from "./block-range";

function picking(editable = true) {
  const state = liveState(paragraph("abc"), paragraph("d"));
  const view = fakeView(state.apply(showPick(state.tr, pickOf(state.doc, "abc"))));
  view.editable = editable;
  const send = (name: keyof typeof blockDomEvents, event: object) => blockDomEvents[name](view as unknown as EditorView, event as never);
  return { view, send, picked: () => pickedRange(view.state)?.nodes.map(draw).join(" ") ?? "typing" };
}

describe("page events while blocks are picked", () => {
  test("a click in the page lets go", () => {
    const page = picking();
    expect(page.send("mousedown", {})).toBe(false);
    expect(page.picked()).toBe("typing");
  });

  test("an input method or dictation starts at the end of the block", () => {
    for (const [name, event] of [["compositionstart", {}], ["beforeinput", { inputType: "insertText" }], ["beforeinput", { inputType: "insertCompositionText" }]] as const) {
      const page = picking();
      expect(page.send(name, event)).toBe(false);
      expect(page.picked()).toBe("typing");
      expect(page.view.state.selection.$from.parentOffset).toBe(3);
    }
  });

  test("other input events change nothing", () => {
    const page = picking();
    page.send("beforeinput", { inputType: "historyUndo" });
    expect(page.picked()).toBe("abc");
  });

  test("a locked page ignores typing", () => {
    const page = picking(false);
    page.send("compositionstart", {});
    page.send("beforeinput", { inputType: "insertText" });
    expect(page.picked()).toBe("abc");
  });

  test("moving to another field lets go, the block menu and another window do not", () => {
    const inside = (selector: string) => ({ relatedTarget: { closest: (wanted: string) => (wanted.includes(selector) ? {} : null) } });
    const page = picking();
    page.send("blur", { relatedTarget: null });
    page.send("blur", inside(".block-menu"));
    page.send("blur", inside(".block-handles"));
    expect(page.picked()).toBe("abc");
    page.send("blur", inside(".page-title-input"));
    expect(page.picked()).toBe("typing");
  });
});

describe("the page element", () => {
  test("hides the cursor only while blocks are picked", () => {
    const page = picking();
    expect(blockAttributes(page.view.state, true).class).toBe("has-picked-blocks");
    expect(blockAttributes(liveState(paragraph("a")), true).class).toBeUndefined();
  });

  test("a locked page can still be reached with the keyboard", () => {
    expect(blockAttributes(liveState(paragraph("a")), false).tabindex).toBe("0");
    expect(blockAttributes(liveState(paragraph("a")), true).tabindex).toBeUndefined();
  });
});

describe("the plain text of copied blocks", () => {
  test("is markdown, so other apps and agents can read it", () => {
    const editor = headlessEditor(paragraph("শুরু"), todos("one", "two"), bullets("x"));
    const range = (name: string, head = name) => blockRange(editor.state.doc, pickOf(editor.state.doc, name, head))!;
    expect(markdownOfBlocks(editor, range("শুরু", "one")).trim()).toBe("শুরু\n\n- [ ] one\n- [ ] two");
    expect(markdownOfBlocks(editor, range("two")).trim()).toBe("- [ ] two");
  });
});
