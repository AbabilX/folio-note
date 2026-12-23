import type { EditorView } from "@tiptap/pm/view";
import { IS_MAC } from "../../../lib/shortcuts/platform";
import { changeKeepingToggles, pickBlocks } from "./apply-block-change";
import { blockCommandFor, movesBlocks } from "./block-commands";
import { blockRange } from "./block-range";
import { currentPick } from "./block-selection-plugin";
import { closesFindBar, escapeBelongsToPopup } from "./escape-guard";
import { moveBlocks, type MoveDirection } from "./move-blocks";
import { pickFromSelection } from "./navigate-blocks";
import { runBlockCommand } from "./run-block-command";

export function handlePickedKey(view: EditorView, event: KeyboardEvent): boolean {
  if (!currentPick(view.state)) return false;
  const command = blockCommandFor(event, IS_MAC);
  if (!command) return false;
  if (command === "outer" && escapeBelongsToPopup(view)) return false;
  if (command === "outer" && closesFindBar(view)) return true;
  return runBlockCommand(view, command);
}

function pickCurrentBlock(view: EditorView): boolean {
  const pick = pickFromSelection(view.state);
  if (!pick || escapeBelongsToPopup(view)) return false;
  if (closesFindBar(view)) return true;
  pickBlocks(view, pick);
  return true;
}

function moveCurrentBlock(view: EditorView, direction: MoveDirection): boolean {
  const pick = pickFromSelection(view.state);
  const range = pick && blockRange(view.state.doc, pick);
  const change = range && moveBlocks(view.state, range, direction);
  if (change) changeKeepingToggles(view, change.tr.scrollIntoView());
  return true;
}

export function handleTextKey(view: EditorView, event: KeyboardEvent): boolean {
  if (currentPick(view.state)) return false;
  const hasModifier = event.metaKey || event.ctrlKey || event.altKey || event.shiftKey;
  if (event.key === "Escape" && !hasModifier && !event.isComposing) return pickCurrentBlock(view);
  const direction = view.editable && movesBlocks(event, IS_MAC);
  return direction ? moveCurrentBlock(view, direction) : false;
}

export function handleLockedKey(view: EditorView, event: KeyboardEvent): boolean {
  if (view.editable || !(handlePickedKey(view, event) || handleTextKey(view, event))) return false;
  event.preventDefault();
  return true;
}
