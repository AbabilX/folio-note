import type { ChainedCommands, JSONContent } from "@tiptap/react";

const emptyParagraph = { type: "paragraph" };

export const NEW_TOGGLE: JSONContent = { type: "details", content: [{ type: "detailsSummary" }, emptyParagraph] };

export const SAMPLE_DIAGRAM = "flowchart TD\n  Start --> Idea\n  Idea --> Done";

export function newColumns(count: number): JSONContent {
  const column = { type: "column", content: [emptyParagraph] };
  return { type: "columns", content: Array.from({ length: count }, () => column) };
}

export function insertBlock(chain: ChainedCommands, block: JSONContent | JSONContent[], cursorOffset: number, topLevel = false): ChainedCommands {
  return chain.command(({ tr, state, commands }) => {
    const $from = tr.selection.$from;
    const depth = topLevel ? 1 : Math.max(1, $from.depth);
    const current = $from.node(depth);
    const start = $from.before(depth);
    const end = $from.after(depth);
    const replaceCurrent = current.type.name === "paragraph" && current.content.size === 0;
    const at = replaceCurrent ? start : end;
    const inserted = commands.insertContentAt(replaceCurrent ? { from: start, to: end } : at, block);
    if (inserted && cursorOffset >= 0) commands.setTextSelection(at + cursorOffset);
    return inserted && state.doc !== null;
  });
}

export function insertDiagram(chain: ChainedCommands): ChainedCommands {
  return chain.setCodeBlock({ language: "mermaid" }).command(({ tr }) => {
    if (tr.selection.$from.parent.content.size === 0) tr.insertText(SAMPLE_DIAGRAM);
    return true;
  });
}
