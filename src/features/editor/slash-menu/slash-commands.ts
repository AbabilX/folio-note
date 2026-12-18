import type { ChainedCommands, Editor, Range } from "@tiptap/react";
import { tocParagraph } from "../toc-block/toc-marker";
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
  table: (chain) => chain.insertTable({ rows: 3, cols: 3, withHeaderRow: true }),
  callout: (chain) => chain.setNode("callout"),
  toc: (chain) => chain.insertContent([tocParagraph(), { type: "paragraph" }]),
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
