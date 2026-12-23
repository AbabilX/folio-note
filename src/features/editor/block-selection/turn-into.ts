import { Fragment, type Node as ProseMirrorNode, type Schema } from "@tiptap/pm/model";
import type { EditorState } from "@tiptap/pm/state";
import type { SlashItemId } from "../slash-menu/slash-items";
import { wholeListRange, type BlockRange } from "./block-range";
import { isList } from "./block-tree";
import type { BlockChange } from "./move-blocks";
import { settleBlocks } from "./place-blocks";
import { codeContent, isTurnable, linesOf, type TurnLine } from "./turn-lines";

export const TURN_KINDS = ["text", "heading1", "heading2", "heading3", "bullet", "numbered", "todo", "quote", "code", "callout"] as const satisfies SlashItemId[];

export type TurnKind = (typeof TURN_KINDS)[number];

const LIST_NAMES: Partial<Record<TurnKind, [list: string, item: string]>> = {
  bullet: ["bulletList", "listItem"],
  numbered: ["orderedList", "listItem"],
  todo: ["taskList", "taskItem"],
};

const HEADING_LEVELS: Partial<Record<TurnKind, number>> = { heading1: 1, heading2: 2, heading3: 3 };

function plainBlock(schema: Schema, kind: TurnKind, inline: Fragment): ProseMirrorNode {
  const level = HEADING_LEVELS[kind];
  if (level) return schema.nodes.heading.create({ level }, inline);
  if (kind === "callout") return schema.nodes.callout.create(null, inline);
  if (kind === "code") return schema.nodes.codeBlock.create(null, codeContent(schema, inline));
  return schema.nodes.paragraph.create(null, inline);
}

function blocksFromLines(schema: Schema, kind: TurnKind, lines: TurnLine[]): ProseMirrorNode[] {
  if (lines.length === 0) return [];
  const list = LIST_NAMES[kind];
  if (list) {
    const [listName, itemName] = list;
    const items = lines.map((line) =>
      schema.nodes[itemName].create(kind === "todo" ? { checked: line.checked } : null, [schema.nodes.paragraph.create(null, line.inline), ...line.children]),
    );
    return [schema.nodes[listName].create(null, items)];
  }
  const blocks = lines.flatMap((line) => [plainBlock(schema, kind, line.inline), ...line.children]);
  return kind === "quote" ? [schema.nodes.blockquote.create(null, blocks)] : blocks;
}

function turnedBlocks(schema: Schema, nodes: ProseMirrorNode[], kind: TurnKind): ProseMirrorNode[] {
  const result: ProseMirrorNode[] = [];
  let lines: TurnLine[] = [];
  const finishLines = () => {
    result.push(...blocksFromLines(schema, kind, lines));
    lines = [];
  };
  for (const part of nodes.flatMap(linesOf)) {
    if ("inline" in part) {
      lines.push(part);
    } else {
      finishLines();
      result.push(part);
    }
  }
  finishLines();
  return result;
}

export function canTurnInto(range: BlockRange): boolean {
  return range.nodes.some(isTurnable);
}

function itemsAround(range: BlockRange): { before: ProseMirrorNode[]; after: ProseMirrorNode[] } {
  const list = range.container;
  if (!isList(list)) return { before: [], after: [] };
  const earlier = list.children.slice(0, range.startIndex);
  const later = list.children.slice(range.endIndex + 1);
  const goesOnCounting = list.type.name === "orderedList" ? { ...list.attrs, start: (list.attrs.start ?? 1) + earlier.length } : list.attrs;
  return {
    before: earlier.length ? [list.copy(Fragment.from(earlier))] : [],
    after: later.length ? [list.type.create(goesOnCounting, later)] : [],
  };
}

export function turnBlocksInto(state: EditorState, picked: BlockRange, kind: TurnKind): BlockChange | null {
  const range = wholeListRange(state.doc, picked);
  if (!canTurnInto(range) || range.container.type.name === LIST_NAMES[kind]?.[0]) return null;
  const nodes = turnedBlocks(state.schema, range.nodes, kind);
  if (Fragment.from(nodes).eq(Fragment.from(range.nodes))) return null;
  const { before, after } = itemsAround(range);
  const $from = state.doc.resolve(range.from);
  const outside = isList(range.container) ? { from: $from.before(), to: $from.after() } : range;
  const from = outside.from + Fragment.from(before).size;
  const { tr } = state;
  tr.replaceWith(outside.from, outside.to, [...before, ...nodes, ...after]);
  return { tr, pick: settleBlocks(tr, from, from + Fragment.from(nodes).size) };
}
