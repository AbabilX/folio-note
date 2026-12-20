import type { ChainedCommands } from "@tiptap/react";

const TABLE_ROWS = 3;
const TABLE_COLUMNS = 3;

export function insertDefaultTable(chain: ChainedCommands): ChainedCommands {
  return chain.insertTable({ rows: TABLE_ROWS, cols: TABLE_COLUMNS, withHeaderRow: true }).command(({ tr, state }) => {
    const last = tr.doc.lastChild;
    if (last?.type.name === "table") tr.insert(tr.doc.content.size, state.schema.nodes.paragraph.create());
    return true;
  });
}
