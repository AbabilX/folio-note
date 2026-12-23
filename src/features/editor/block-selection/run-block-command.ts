import type { EditorView } from "@tiptap/pm/view";
import { requestBlockMenu } from "../drag-handle/block-menu-request";
import { applyBlockChange, pickBlocks, scrollToPick } from "./apply-block-change";
import type { BlockCommand } from "./block-commands";
import type { BlockPick, BlockRange } from "./block-range";
import { currentPick, pickedRange } from "./block-selection-plugin";
import { deleteBlocks, duplicateBlocks } from "./edit-blocks";
import { indentBlocks, outdentBlocks } from "./indent-blocks";
import { leaveBlocks, selectTextOfBlocks } from "./leave-blocks";
import { moveBlocks } from "./move-blocks";
import { extendPick, movePick, outerPick, pickAll } from "./navigate-blocks";
import { isClosedToggle } from "./open-toggles";

type Edit = (state: EditorView["state"], range: BlockRange) => ReturnType<typeof deleteBlocks>;

const EDITS: Partial<Record<BlockCommand, Edit>> = {
  delete: deleteBlocks,
  duplicate: duplicateBlocks,
  indent: indentBlocks,
  outdent: outdentBlocks,
  "move-up": (state, range) => moveBlocks(state, range, "up"),
  "move-down": (state, range) => moveBlocks(state, range, "down"),
};

type Walk = (view: EditorView, pick: BlockPick) => BlockPick | null;

const closedIn = (view: EditorView) => (pos: number) => isClosedToggle(view, pos);

const WALKS: Partial<Record<BlockCommand, Walk>> = {
  up: (view, pick) => movePick(view.state.doc, pick, "up", closedIn(view)),
  down: (view, pick) => movePick(view.state.doc, pick, "down", closedIn(view)),
  "extend-up": (view, pick) => extendPick(view.state.doc, pick, "up", closedIn(view)),
  "extend-down": (view, pick) => extendPick(view.state.doc, pick, "down", closedIn(view)),
};

function walkTo(view: EditorView, pick: BlockPick | null) {
  if (!pick) return;
  pickBlocks(view, pick);
  scrollToPick(view);
}

function returnToText(view: EditorView, edge: "start" | "end") {
  const tr = view.editable ? leaveBlocks(view.state, edge) : null;
  if (tr) view.dispatch(tr);
  else pickBlocks(view, null);
}

function prepareTextForKey(view: EditorView, command: "type" | "format"): false {
  const tr = command === "type" ? leaveBlocks(view.state, "end") : selectTextOfBlocks(view.state);
  if (tr && view.editable) view.dispatch(tr);
  return false;
}

export function runBlockCommand(view: EditorView, command: BlockCommand): boolean {
  const pick = currentPick(view.state);
  const range = pickedRange(view.state);
  if (!pick || !range) return false;
  if (command === "type" || command === "format") return prepareTextForKey(view, command);
  const edit = EDITS[command];
  const walk = WALKS[command];
  if (edit) applyBlockChange(view, edit(view.state, range));
  if (walk) walkTo(view, walk(view, pick));
  if (command === "outer") pickBlocks(view, outerPick(view.state.doc, pick));
  if (command === "all") pickBlocks(view, pickAll(view.state.doc));
  if (command === "menu") requestBlockMenu(view.dom, view.nodeDOM(pick.head) as Element | null);
  if (command === "text-start") returnToText(view, "start");
  if (command === "text-end") returnToText(view, "end");
  return true;
}
