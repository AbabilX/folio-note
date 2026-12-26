import { describe, expect, test } from "bun:test";
import { looksLikeMarkdown } from "./looks-like-markdown";
import { blockTypes, headlessEditor, paragraph } from "../table/headless-editor";
import { looksLikeMarkdown } from "./looks-like-markdown";
import { pastedMarkdown } from "./pasted-tasks";

function pasteMarkdown(text: string) {
  const editor = headlessEditor(paragraph());
  editor.commands.setTextSelection(1);
  expect(looksLikeMarkdown(text)).toBe(true);
  editor.commands.insertContent(pastedMarkdown(text), { contentType: "markdown" });
  return editor;
}

function firstTask(editor: ReturnType<typeof headlessEditor>) {
  let found: { checked: boolean; text: string } | null = null;
  editor.state.doc.descendants((node) => {
    if (!found && node.type.name === "taskItem") found = { checked: Boolean(node.attrs.checked), text: node.textContent };
  });
  return found;
}

describe("pasting to-do lines", () => {
  test("- [ ] task becomes a to-do item", () => {
    const editor = pasteMarkdown("- [ ] buy milk");
    expect(blockTypes(editor)).toContain("taskList");
    expect(firstTask(editor)).toEqual({ checked: false, text: "buy milk" });
  });

  test("[ ] task without a dash becomes a to-do item", () => {
    const editor = pasteMarkdown("[ ] buy milk");
    expect(blockTypes(editor)).toContain("taskList");
    expect(firstTask(editor)).toEqual({ checked: false, text: "buy milk" });
  });

  test("[x] done becomes a checked to-do item", () => {
    const editor = pasteMarkdown("[x] call mum");
    expect(firstTask(editor)).toEqual({ checked: true, text: "call mum" });
  });

  test("leaves other text alone", () => {
    expect(pastedMarkdown("see [link](https://a.b)\n- one")).toBe("see [link](https://a.b)\n- one");
  });
});

test("a very long run of blank lines is handled at once", () => {
  const blanks = `x${" \n".repeat(50_000)}`;
  const started = performance.now();
  expect(pastedMarkdown(blanks)).toBe(blanks);
  expect(looksLikeMarkdown(blanks)).toBe(false);
  expect(performance.now() - started).toBeLessThan(300);
});
