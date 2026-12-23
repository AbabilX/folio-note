import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { Plugin, PluginKey, type EditorState, type EditorStateConfig, type Transaction } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { blockRange, type BlockPick, type BlockRange } from "./block-range";
import { recallPick, rememberPicks, type PickedDoc } from "./pick-memory";

interface BlockSelectionState {
  pick: BlockPick | null;
  memory: PickedDoc[];
}

export const PICKING_CLASS = "has-picked-blocks";

const HISTORY_META = "history$";

const blockSelectionKey = new PluginKey<BlockSelectionState>("blockSelection");

export function showPick(tr: Transaction, pick: BlockPick | null): Transaction {
  return tr.setMeta(blockSelectionKey, { pick });
}

export function currentPick(state: EditorState): BlockPick | null {
  return blockSelectionKey.getState(state)?.pick ?? null;
}

export function pickedRange(state: EditorState): BlockRange | null {
  const pick = currentPick(state);
  return pick && blockRange(state.doc, pick);
}

function validPick(doc: ProseMirrorNode, pick: BlockPick | null): BlockPick | null {
  return pick && blockRange(doc, pick) ? pick : null;
}

function followPick(tr: Transaction, pick: BlockPick): BlockPick | null {
  const anchor = tr.mapping.mapResult(pick.anchor, 1);
  const head = tr.mapping.mapResult(pick.head, 1);
  return anchor.deletedAfter || head.deletedAfter ? null : validPick(tr.doc, { anchor: anchor.pos, head: head.pos });
}

function showNewPick(tr: Transaction, value: BlockSelectionState, wanted: BlockPick | null): BlockSelectionState {
  const pick = validPick(tr.doc, wanted);
  if (!tr.docChanged || !pick || !value.pick) return { ...value, pick };
  return { pick, memory: rememberPicks(value.memory, { doc: tr.before, pick: value.pick }, { doc: tr.doc, pick }) };
}

function nextState(tr: Transaction, value: BlockSelectionState): BlockSelectionState {
  const shown = tr.getMeta(blockSelectionKey) as { pick: BlockPick | null } | undefined;
  if (shown) return showNewPick(tr, value, shown.pick);
  if (!value.pick) return value;
  if (tr.getMeta(HISTORY_META)) return { ...value, pick: recallPick(value.memory, tr.doc) ?? followPick(tr, value.pick) };
  const comesFromOutside = tr.getMeta("addToHistory") === false || tr.getMeta("appendedTransaction");
  if (tr.docChanged && comesFromOutside) return { ...value, pick: followPick(tr, value.pick) };
  return tr.docChanged || tr.selectionSet ? { ...value, pick: null } : value;
}

function pickDecorations(state: EditorState): DecorationSet | null {
  const range = pickedRange(state);
  if (!range) return null;
  let pos = range.from;
  const marks = range.nodes.map((node) => {
    const start = pos;
    pos += node.nodeSize;
    return Decoration.node(start, pos, { class: "picked-block" });
  });
  return DecorationSet.create(state.doc, marks);
}

export function blockSelectionPlugin(props: NonNullable<Plugin<BlockSelectionState>["props"]> = {}) {
  return new Plugin<BlockSelectionState>({
    key: blockSelectionKey,
    state: {
      init: (_config: EditorStateConfig) => ({ pick: null, memory: [] }),
      apply: nextState,
    },
    props: { ...props, decorations: pickDecorations },
  });
}
