import type { EditorState } from "@tiptap/pm/state";
import type { EditorView } from "@tiptap/pm/view";
import { pickBlocks } from "./apply-block-change";
import { currentPick, PICKING_CLASS } from "./block-selection-plugin";
import { leaveBlocks } from "./leave-blocks";

const TYPING_INPUTS = new Set(["insertText", "insertCompositionText", "insertReplacementText", "insertFromDictation"]);
const KEEPS_PICK = ".block-menu, .block-handles";

function typeAtEndOfBlock(view: EditorView): boolean {
  const tr = view.editable ? leaveBlocks(view.state, "end") : null;
  if (tr) view.dispatch(tr);
  return false;
}

function letGo(view: EditorView): boolean {
  if (currentPick(view.state)) pickBlocks(view, null);
  return false;
}

function allowEmptyCopy(view: EditorView, event: Event): boolean {
  if (!currentPick(view.state)) return false;
  event.preventDefault();
  return true;
}

export const blockDomEvents = {
  mousedown: letGo,
  compositionstart: typeAtEndOfBlock,
  beforeinput: (view: EditorView, event: InputEvent) => (TYPING_INPUTS.has(event.inputType) ? typeAtEndOfBlock(view) : false),
  beforecopy: allowEmptyCopy,
  beforecut: allowEmptyCopy,
  blur(view: EditorView, event: FocusEvent): boolean {
    const next = event.relatedTarget as Element | null;
    return next && !next.closest(KEEPS_PICK) ? letGo(view) : false;
  },
};

export function blockAttributes(state: EditorState, editable: boolean): Record<string, string> {
  const attributes: Record<string, string> = {};
  if (currentPick(state)) attributes.class = PICKING_CLASS;
  if (!editable) attributes.tabindex = "0";
  return attributes;
}
