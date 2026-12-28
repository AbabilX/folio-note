import { Extension, type Editor } from "@tiptap/core";
import { GapCursor } from "@tiptap/pm/gapcursor";
import { Plugin, PluginKey } from "@tiptap/pm/state";

const stillSelectionKey = new PluginKey("stillSelection");

/**
 * Link cards and the table of contents turn back into plain text while the
 * cursor is in them. A reader has no cursor, so it is parked in front of the
 * page and never moves. Marking and copying text is left to the browser.
 */
export const StillSelection = Extension.create({
  name: "stillSelection",
  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: stillSelectionKey,
        filterTransaction: (transaction) => !transaction.selectionSet || transaction.docChanged || transaction.getMeta(stillSelectionKey) === true,
      }),
    ];
  },
});

export function parkSelection(editor: Editor) {
  const { tr } = editor.state;
  editor.view.dispatch(tr.setSelection(new GapCursor(tr.doc.resolve(0))).setMeta(stillSelectionKey, true));
}
