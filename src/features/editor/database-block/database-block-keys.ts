import { Plugin, type EditorState } from "@tiptap/pm/state";
import type { EditorView } from "@tiptap/pm/view";
import { pickBlocks } from "../block-selection/apply-block-change";
import { isEmptyLine } from "../block-selection/edit-blocks";
import { isDatabaseParagraph } from "./database-paragraphs";

const BACKWARD = ["Backspace", "ArrowUp", "ArrowLeft"];
const FORWARD = ["Delete", "ArrowDown", "ArrowRight"];

type IsAtEdgeLine = (direction: "up" | "down") => boolean;

function isAtEdge({ selection: { $from } }: EditorState, key: string, isAtEdgeLine: IsAtEdgeLine): boolean {
  if (key === "ArrowUp") return isAtEdgeLine("up");
  if (key === "ArrowDown") return isAtEdgeLine("down");
  return $from.parentOffset === (BACKWARD.includes(key) ? 0 : $from.parent.content.size);
}

export function databaseBeside(state: EditorState, key: string, isAtEdgeLine: IsAtEdgeLine): number | null {
  const { $from, empty } = state.selection;
  const isBackward = BACKWARD.includes(key);
  if (!empty || $from.depth !== 1 || (!isBackward && !FORWARD.includes(key))) return null;
  const index = $from.index(0) + (isBackward ? -1 : 1);
  const beside = state.doc.maybeChild(index);
  if (!beside || !isDatabaseParagraph(beside) || !isAtEdge(state, key, isAtEdgeLine)) return null;
  return $from.posAtIndex(index, 0);
}

function handleKeyDown(view: EditorView, event: KeyboardEvent): boolean {
  if (event.shiftKey || event.altKey || event.metaKey || event.ctrlKey || event.isComposing) return false;
  const position = databaseBeside(view.state, event.key, (direction) => view.endOfTextblock(direction));
  if (position === null) return false;
  const { $from } = view.state.selection;
  if (event.key === "Backspace" && view.editable && isEmptyLine($from.parent)) view.dispatch(view.state.tr.delete($from.before(1), $from.after(1)));
  pickBlocks(view, { anchor: position, head: position });
  return true;
}

export function databaseBlockKeysPlugin() {
  return new Plugin({ props: { handleKeyDown } });
}
