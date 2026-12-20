import { CellSelection } from "@tiptap/pm/tables";
import type { EditorState } from "@tiptap/pm/state";

export function tablePosition(state: EditorState): number | null {
  const { $from } = state.selection;
  for (let depth = $from.depth; depth > 0; depth--) {
    if ($from.node(depth).type.name === "table") return $from.before(depth);
  }
  return null;
}

export function shouldShowTableMenu(state: EditorState, editable: boolean): boolean {
  if (!editable || tablePosition(state) === null) return false;
  const { selection } = state;
  return selection.empty || selection instanceof CellSelection;
}
