import { describe, expect, test } from "bun:test";
import { Editor } from "@tiptap/core";
import { buildExtensions } from "../../editor/editor-extensions";
import { blockHunks, parseDoc } from "./review-diff";
import { revertOnCurrent } from "./review-rebase";
import { normalizeDoc } from "./review-normalize";

const text = (value: string, marks?: { type: string; attrs?: object }[]) => ({ type: "text", text: value, ...(marks ? { marks } : {}) });
const para = (...content: object[]) => ({ type: "paragraph", content });

const AGENT_DOC = {
  type: "doc",
  content: [
    { type: "heading", attrs: { level: 2 }, content: [text("Title")] },
    para(text("Plain "), text("bold", [{ type: "bold" }]), text(" link", [{ type: "link", attrs: { href: "https://a.test" } }])),
    { type: "bulletList", content: [{ type: "listItem", content: [para(text("one"))] }] },
    { type: "orderedList", content: [{ type: "listItem", content: [para(text("first"))] }] },
    { type: "taskList", content: [{ type: "taskItem", attrs: { checked: false }, content: [para(text("todo"))] }] },
    { type: "codeBlock", attrs: { language: "js" }, content: [text("let a = 1;")] },
    { type: "blockquote", content: [para(text("quoted"))] },
    {
      type: "table",
      content: [{ type: "tableRow", content: [{ type: "tableHeader", content: [para(text("h"))] }, { type: "tableCell", content: [para(text("c"))] }] }],
    },
    { type: "horizontalRule" },
  ],
};

function throughEditor(json: object): object {
  const editor = new Editor({ element: null, extensions: buildExtensions(() => {}), content: json });
  const result = editor.getJSON();
  editor.destroy();
  return result;
}

describe("normalizeDoc", () => {
  test("a doc that only went through the editor is not seen as edited", () => {
    const agent = parseDoc(JSON.stringify(AGENT_DOC));
    const saved = parseDoc(JSON.stringify(throughEditor(AGENT_DOC)));
    expect(blockHunks(normalizeDoc(agent), normalizeDoc(saved))).toEqual([]);
  });

  test("a real edit is still seen", () => {
    const agent = parseDoc(JSON.stringify(AGENT_DOC));
    const edited = JSON.parse(JSON.stringify(throughEditor(AGENT_DOC)));
    edited.content[1].content[0].text = "Changed ";
    const hunks = blockHunks(normalizeDoc(agent), normalizeDoc(parseDoc(JSON.stringify(edited))));
    expect(hunks).toEqual([{ oldFrom: 1, oldTo: 2, newFrom: 1, newTo: 2 }]);
  });

  test("a doc the schema does not know is left as it is", () => {
    const odd = { type: "doc", content: [{ type: "unknownThing" }] };
    expect(normalizeDoc(odd)).toEqual(odd);
  });

  test("an empty doc stays empty", () => {
    expect(normalizeDoc({ type: "doc", content: [] }).content ?? []).toEqual([]);
  });
});

describe("revert after the editor saved the page", () => {
  test("agent blocks can be taken out of the editor's copy without a conflict", () => {
    const before = normalizeDoc(parseDoc(JSON.stringify(AGENT_DOC)));
    const afterJson = { ...AGENT_DOC, content: [...AGENT_DOC.content, para(text("Agent was here"))] };
    const after = normalizeDoc(parseDoc(JSON.stringify(afterJson)));
    const current = normalizeDoc(parseDoc(JSON.stringify(throughEditor(afterJson))));
    const hunks = blockHunks(before, after);
    expect(hunks.length).toBe(1);
    expect(revertOnCurrent(before, after, current, hunks)?.content).toEqual(before.content);
  });
});
