import type { Editor } from "@tiptap/core";
import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { TextSelection } from "@tiptap/pm/state";
import { ToggleNode } from "./toggle-schema";
import { toggleView } from "./toggle-view";
import "./toggle.css";

function isEmptyParagraph(node: ProseMirrorNode): boolean {
  return node.type.name === "paragraph" && node.content.size === 0;
}

function isToggleOpen(editor: Editor, detailsPos: number): boolean {
  if (typeof HTMLElement === "undefined" || !("nodeDOM" in editor.view)) return true;
  const dom = editor.view.nodeDOM(detailsPos);
  if (!(dom instanceof HTMLElement)) return true;
  return dom.hasAttribute("data-open");
}

function insertParagraphAfter(editor: Editor, position: number): boolean {
  const paragraph = editor.state.schema.nodes.paragraph.create();
  const tr = editor.state.tr.insert(position, paragraph);
  tr.setSelection(TextSelection.create(tr.doc, position + 1)).scrollIntoView();
  editor.view.dispatch(tr);
  return true;
}

function handleSummaryEnter(editor: Editor): boolean {
  const { $from, empty } = editor.state.selection;
  if (!empty || $from.parent.type.name !== "detailsSummary") return false;
  const detailsDepth = $from.depth - 1;
  if (detailsDepth < 1 || $from.node(detailsDepth).type.name !== "details") return false;

  const detailsNode = $from.node(detailsDepth);
  const detailsPos = $from.before(detailsDepth);
  const detailsEnd = $from.after(detailsDepth);
  const summaryEnd = $from.end();
  const atEndOfSummary = $from.pos === summaryEnd;

  // Pressing Enter at the end of a collapsed toggle creates a line below it instead of unfolding it.
  if (atEndOfSummary && !isToggleOpen(editor, detailsPos)) {
    return insertParagraphAfter(editor, detailsEnd);
  }

  const bodyStart = $from.after();
  const firstBodyChild = detailsNode.child(1);
  const trailingText = atEndOfSummary ? null : $from.parent.content.cut($from.parentOffset);
  const tr = editor.state.tr;

  if (!atEndOfSummary) {
    tr.delete($from.pos, summaryEnd);
  }

  const mappedBodyStart = tr.mapping.map(bodyStart);
  if (isEmptyParagraph(firstBodyChild)) {
    if (trailingText && trailingText.size > 0) {
      tr.insert(mappedBodyStart + 1, trailingText);
    }
  } else {
    const paragraph = editor.state.schema.nodes.paragraph.create(null, trailingText ?? undefined);
    tr.insert(mappedBodyStart, paragraph);
  }

  tr.setSelection(TextSelection.create(tr.doc, mappedBodyStart + 1)).scrollIntoView();
  editor.view.dispatch(tr);
  return true;
}

function hasOnlyEmptyParagraphsAfter(detailsNode: ProseMirrorNode, childIndex: number): boolean {
  for (let i = childIndex + 1; i < detailsNode.childCount; i += 1) {
    if (!isEmptyParagraph(detailsNode.child(i))) return false;
  }
  return true;
}

function handleBodyExitEnter(editor: Editor): boolean {
  const { $from, empty } = editor.state.selection;
  if (!empty || !isEmptyParagraph($from.parent)) return false;

  const detailsDepth = $from.depth - 1;
  if (detailsDepth < 1 || $from.node(detailsDepth).type.name !== "details") return false;

  const detailsNode = $from.node(detailsDepth);
  const childIndex = $from.index(detailsDepth);
  if (childIndex < 1 || !hasOnlyEmptyParagraphsAfter(detailsNode, childIndex)) return false;

  const detailsEnd = $from.after(detailsDepth);
  const detailsInnerEnd = $from.end(detailsDepth);
  const tr = editor.state.tr;

  // Keep at least one body block inside `details` to satisfy `detailsSummary block+`.
  const deleteFrom = childIndex > 1 ? $from.before() : $from.after();
  if (deleteFrom < detailsInnerEnd) {
    tr.delete(deleteFrom, detailsInnerEnd);
  }

  const insertPos = tr.mapping.map(detailsEnd);
  tr.insert(insertPos, editor.state.schema.nodes.paragraph.create());
  tr.setSelection(TextSelection.create(tr.doc, insertPos + 1)).scrollIntoView();
  editor.view.dispatch(tr);
  return true;
}

export const Toggle = ToggleNode.extend({
  addNodeView() {
    return toggleView;
  },

  addKeyboardShortcuts() {
    return {
      Enter: ({ editor }) => handleSummaryEnter(editor) || handleBodyExitEnter(editor),
    };
  },
});
