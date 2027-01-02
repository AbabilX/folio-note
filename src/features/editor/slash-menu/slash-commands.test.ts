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

describe("slash callouts", () => {
  test("each item makes a callout with its own look", () => {
    const icons = (["callout", "calloutInfo", "calloutWarning", "calloutSuccess"] as const).map((id) => {
      const editor = headlessEditor(paragraph("/c"));
      runSlashItem(editor, { from: 1, to: 3 }, id, () => {});
      return editor.getJSON().content![0].attrs?.icon;
    });
    expect(icons).toEqual(["💡", "ℹ️", "⚠️", "✅"]);
  });
});

describe("slash dates and page links", () => {
  const typed = (id: "dateToday" | "linkToPage") => {
    const editor = headlessEditor(paragraph("Due /x"));
    editor.commands.setTextSelection(7);
    runSlashItem(editor, { from: 5, to: 7 }, id, () => {});
    return editor.state.doc.textContent;
  };

  test("Date today writes the day in the text", () => {
    expect(typed("dateToday")).toMatch(/^Due @\d{4}-\d{2}-\d{2} $/);
  });

  test("Link to page opens the page list the same way as typing [[", () => {
    expect(typed("linkToPage")).toBe("Due [[");
  });
});

test("GenUI slash command inserts a dashboard", () => {
  const editor = headlessEditor(paragraph("/genui"));
  runSlashItem(editor, {from:1,to:7}, "genui", () => {});
  const [block] = codeBlocks(editor);
  expect(block.language).toBe("genui");
  expect(JSON.parse(block.text).type).toBe("dashboard");
});
