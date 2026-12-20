import { Extension, type Editor } from "@tiptap/core";
import { Selection, TextSelection, type EditorState } from "@tiptap/pm/state";
import { goToNextCell, isInTable } from "@tiptap/pm/tables";

const LIST_ITEMS = ["listItem", "taskItem"];

function isInListItem(state: EditorState): boolean {
  const { $from } = state.selection;
  for (let depth = $from.depth; depth > 0; depth--) {
    const name = $from.node(depth).type.name;
    if (LIST_ITEMS.includes(name)) return true;
    if (name === "tableCell" || name === "tableHeader") return false;
  }
  return false;
}

export function cellEndSelection(state: EditorState, direction: 1 | -1): Selection | null {
  let moved: Selection | null = null;
  goToNextCell(direction)(state, (tr) => {
    moved = tr.selection;
  });
  if (!moved) return null;
  return TextSelection.near(state.doc.resolve((moved as Selection).to), -1);
}

function moveToCell(editor: Editor, direction: 1 | -1): boolean {
  const target = cellEndSelection(editor.state, direction);
  if (!target) return false;
  return editor.commands.command(({ tr }) => {
    tr.setSelection(target).scrollIntoView();
    return true;
  });
}

function shouldHandle(editor: Editor): boolean {
  return editor.isEditable && isInTable(editor.state) && !isInListItem(editor.state);
}

export const TableTab = Extension.create({
  name: "tableTab",
  priority: 150,

  addKeyboardShortcuts() {
    return {
      Tab: ({ editor }) => {
        if (!shouldHandle(editor)) return false;
        if (moveToCell(editor, 1)) return true;
        return editor.commands.addRowAfter() && moveToCell(editor, 1);
      },
      "Shift-Tab": ({ editor }) => {
        if (!shouldHandle(editor)) return false;
        moveToCell(editor, -1);
        return true;
      },
    };
  },
});
