import { describe, expect, test } from "bun:test";
import { getSchema } from "@tiptap/core";
import { CellSelection, tableEditing } from "@tiptap/pm/tables";
import { EditorState, NodeSelection } from "@tiptap/pm/state";
import { buildExtensions } from "../editor-extensions";
import { blockDragging } from "./block-drag";

const schema = getSchema(buildExtensions(() => {}));
const paragraph = (text: string) => ({ type: "paragraph", content: [{ type: "text", text }] });
const cell = (type: "tableHeader" | "tableCell", text: string) => ({ type, content: [paragraph(text)] });
const table = {
  type: "table",
  content: [
    { type: "tableRow", content: [cell("tableHeader", "h1"), cell("tableHeader", "h2")] },
    { type: "tableRow", content: [cell("tableCell", "a"), cell("tableCell", "b")] },
  ],
};
const image = { type: "attachment", attrs: { id: "a1", name: "p.png", kind: "image", mime: "image/png", size: 1 } };
const code = { type: "codeBlock", attrs: { language: "mermaid" }, content: [{ type: "text", text: "graph TD" }] };
const columns = { type: "columns", content: [{ type: "column", content: [paragraph("l")] }, { type: "column", content: [paragraph("r")] }] };
const toggle = { type: "details", content: [{ type: "detailsSummary", content: [{ type: "text", text: "t" }] }, paragraph("body")] };
const list = { type: "bulletList", content: [{ type: "listItem", content: [paragraph("item")] }] };

function stateWith(...blocks: object[]) {
  return EditorState.create({ schema, doc: schema.nodeFromJSON({ type: "doc", content: blocks }), plugins: [tableEditing()] });
}

function blockPos(state: EditorState, index: number) {
  let pos = 0;
  for (let i = 0; i < index; i++) pos += state.doc.child(i).nodeSize;
  return pos;
}

function dropMoving(state: EditorState, dragging: ReturnType<typeof blockDragging>, insertPos: number) {
  const tr = state.tr;
  dragging.node.replace(tr);
  tr.replaceRangeWith(tr.mapping.map(insertPos), tr.mapping.map(insertPos), dragging.slice.content.firstChild!);
  return state.apply(tr).doc;
}

function topLevelTypes(doc: EditorState["doc"]) {
  const names: string[] = [];
  doc.forEach((node) => names.push(node.type.name));
  return names;
}

describe("blockDragging", () => {
  test("a table node selection becomes a cell selection when normalised, which is why the old drag left a ghost", () => {
    const state = stateWith(paragraph("x"), table);
    const selected = state.apply(state.tr.setSelection(NodeSelection.create(state.doc, blockPos(state, 1))));
    expect(selected.selection).toBeInstanceOf(CellSelection);
  });

  test("moving a table up leaves nothing behind", () => {
    const state = stateWith(paragraph("x"), table);
    const doc = dropMoving(state, blockDragging(state.doc, blockPos(state, 1)), 0);
    expect(topLevelTypes(doc)).toEqual(["table", "paragraph"]);
    expect(doc.child(0).textContent).toBe("h1h2ab");
  });

  test("moving a table down leaves nothing behind", () => {
    const state = stateWith(table, paragraph("x"), paragraph("y"));
    const doc = dropMoving(state, blockDragging(state.doc, 0), blockPos(state, 2));
    expect(topLevelTypes(doc)).toEqual(["paragraph", "table", "paragraph"]);
  });

  test("moving the same table twice never multiplies it", () => {
    let state = stateWith(paragraph("x"), paragraph("y"), table);
    state = EditorState.create({ schema, doc: dropMoving(state, blockDragging(state.doc, blockPos(state, 2)), blockPos(state, 1)), plugins: [tableEditing()] });
    expect(topLevelTypes(state.doc)).toEqual(["paragraph", "table", "paragraph"]);
    state = EditorState.create({ schema, doc: dropMoving(state, blockDragging(state.doc, blockPos(state, 1)), 0), plugins: [tableEditing()] });
    expect(topLevelTypes(state.doc)).toEqual(["table", "paragraph", "paragraph"]);
  });

  test("a table next to another table moves alone", () => {
    const state = stateWith(table, table, paragraph("end"));
    const doc = dropMoving(state, blockDragging(state.doc, 0), state.doc.content.size);
    expect(topLevelTypes(doc)).toEqual(["table", "paragraph", "table"]);
  });

  for (const [name, block] of Object.entries({ paragraph: paragraph("p"), image, code, columns, toggle, list })) {
    test(`a ${name} moves without a residue`, () => {
      const state = stateWith(paragraph("first"), block);
      const doc = dropMoving(state, blockDragging(state.doc, blockPos(state, 1)), 0);
      expect(topLevelTypes(doc)).toHaveLength(2);
      expect(doc.child(0).toJSON()).toEqual(state.doc.child(1).toJSON());
      expect(doc.child(1).textContent).toBe("first");
    });
  }

  test("the drag carries the whole block and asks for a move", () => {
    const state = stateWith(table);
    const dragging = blockDragging(state.doc, 0);
    expect(dragging.move).toBe(true);
    expect(dragging.slice.content.firstChild?.type.name).toBe("table");
    expect(dragging.node.from).toBe(0);
  });
});
