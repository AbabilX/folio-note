import { describe, expect, test } from "bun:test";
import { headlessEditor, paragraph } from "../table/headless-editor";
import { runSlashItem } from "./slash-commands";

function codeBlocks(editor: ReturnType<typeof headlessEditor>) {
  const found: { language: string | null; text: string }[] = [];
  editor.state.doc.descendants((node) => {
    if (node.type.name === "codeBlock") found.push({ language: node.attrs.language, text: node.textContent });
  });
  return found;
}

describe("slash Diagram", () => {
  test("inserts a small sample diagram instead of an empty block", () => {
    const editor = headlessEditor(paragraph("/dia"));
    runSlashItem(editor, { from: 1, to: 5 }, "mermaid", () => {});
    const [block] = codeBlocks(editor);
    expect(block.language).toBe("mermaid");
    expect(block.text.startsWith("flowchart")).toBe(true);
    expect(block.text).toContain("\n");
  });

  test("keeps the text already on the line as the diagram source", () => {
    const editor = headlessEditor(paragraph("graph LR; A-->B /dia"));
    runSlashItem(editor, { from: 17, to: 21 }, "mermaid", () => {});
    expect(codeBlocks(editor)[0].text).toBe("graph LR; A-->B ");
  });
});
