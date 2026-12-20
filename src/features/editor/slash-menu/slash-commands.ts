import type { ChainedCommands, Editor, Range } from "@tiptap/react";
import { insertDefaultTable } from "../table/insert-table";
import { tocParagraph } from "../toc-block/toc-marker";
import { insertBlock, NEW_TOGGLE, newColumns } from "./block-inserts";
import type { SlashItemId } from "./slash-items";

type BlockCommand = (chain: ChainedCommands) => ChainedCommands;

const BLOCK_COMMANDS: Record<Exclude<SlashItemId, "image" | "file">, BlockCommand> = {
  text: (chain) => chain.setParagraph(),
  heading1: (chain) => chain.setNode("heading", { level: 1 }),
  heading2: (chain) => chain.setNode("heading", { level: 2 }),
  heading3: (chain) => chain.setNode("heading", { level: 3 }),
  bullet: (chain) => chain.toggleBulletList(),
  numbered: (chain) => chain.toggleOrderedList(),
  todo: (chain) => chain.toggleTaskList(),
  quote: (chain) => chain.toggleBlockquote(),
  code: (chain) => chain.setCodeBlock(),
  divider: (chain) => chain.setHorizontalRule(),
  table: (chain) => insertDefaultTable(chain),
  callout: (chain) => chain.setNode("callout"),
  toc: (chain) => chain.insertContent([tocParagraph(), { type: "paragraph" }]),
  toggle: (chain) => insertBlock(chain, NEW_TOGGLE, 2),
  mathBlock: (chain) => insertBlock(chain, { type: "mathBlock", attrs: { latex: "" } }, -1),
  mathInline: (chain) => chain.insertContent({ type: "mathInline", attrs: { latex: "" } }),
  mermaid: (chain) => chain.setCodeBlock({ language: "mermaid" }),
  columns2: (chain) => insertBlock(chain, newColumns(2), 3, true),
  columns3: (chain) => insertBlock(chain, newColumns(3), 3, true),
};

export function runSlashItem(
  editor: Editor,
  range: Range,
  id: SlashItemId,
  pickFile: (accept: string) => void,
) {
  const chain = editor.chain().focus().deleteRange(range);
  if (id === "image" || id === "file") {
    chain.run();
    pickFile(id === "image" ? "image/*" : "");
    return;
  }
  BLOCK_COMMANDS[id](chain).run();
}
