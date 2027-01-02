import { templates } from "../../genui/templates";
import type { ChainedCommands, Editor, Range } from "@tiptap/react";
import { localDate } from "../../daily-note/model/local-clock";
import { insertDefaultTable } from "../table/insert-table";
import { tocParagraph } from "../toc-block/toc-marker";
import { insertBlock, insertDiagram, NEW_TOGGLE, newColumns } from "./block-inserts";
import type { SlashItemId } from "./slash-items";
import { isPageCommand, runPageCommand, type PageCommandId } from "./slash-page-commands";

type BlockCommand = (chain: ChainedCommands) => ChainedCommands;

function insertTemplate(index: number): BlockCommand {
  return chain => insertBlock(chain, [
    { type: "codeBlock", attrs: { language: "genui" }, content: [{ type: "text", text: JSON.stringify(templates[index], null, 2) }] },
    { type: "paragraph" },
  ], -1);
}

const BLOCK_COMMANDS: Record<Exclude<SlashItemId, "image" | "file" | PageCommandId>, BlockCommand> = {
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
  callout: (chain) => chain.setNode("callout", { icon: "💡" }),
  calloutInfo: (chain) => chain.setNode("callout", { icon: "ℹ️" }),
  calloutWarning: (chain) => chain.setNode("callout", { icon: "⚠️" }),
  calloutSuccess: (chain) => chain.setNode("callout", { icon: "✅" }),
  toc: (chain) => chain.insertContent([tocParagraph(), { type: "paragraph" }]),
  toggle: (chain) => insertBlock(chain, NEW_TOGGLE, 2),
  mathBlock: (chain) => insertBlock(chain, { type: "mathBlock", attrs: { latex: "" } }, -1),
  mathInline: (chain) => chain.insertContent({ type: "mathInline", attrs: { latex: "" } }),
  genui: insertTemplate(0),
  ...Object.fromEntries(templates.map((_, index) => [`genui-${index}`, insertTemplate(index)])),
  mermaid: (chain) => insertDiagram(chain),
  columns2: (chain) => insertBlock(chain, newColumns(2), 3, true),
  columns3: (chain) => insertBlock(chain, newColumns(3), 3, true),
  linkToPage: (chain) => chain.insertContent([{ type: "text", text: "[[" }]),
  dateToday: (chain) => chain.insertContent([{ type: "text", text: `@${localDate(new Date())} ` }]),
};

export function runSlashItem(
  editor: Editor,
  range: Range,
  id: SlashItemId,
  pickFile: (accept: string) => void,
  pageId: number | null = null,
) {
  const chain = editor.chain().focus().deleteRange(range);
  if (id === "image" || id === "file") {
    chain.run();
    pickFile(id === "image" ? "image/*" : "");
    return;
  }
  if (isPageCommand(id)) {
    chain.run();
    return runPageCommand(editor, id, pageId);
  }
  BLOCK_COMMANDS[id](chain).run();
}
