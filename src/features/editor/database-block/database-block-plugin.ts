import { Plugin, PluginKey, type EditorState } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { hostOf } from "./block-hosts";
import { findDatabaseBlocks, type DatabaseBlock, type PlacedDatabaseBlock } from "./database-paragraphs";

const databaseBlockKey = new PluginKey<PlacedDatabaseBlock[]>("databaseBlock");

export function databaseBlocks(state: EditorState): DatabaseBlock[] {
  return (databaseBlockKey.getState(state) ?? []).map(({ key, databaseId, viewId, title }) => ({ key, databaseId, viewId, title }));
}

const carriesFiles = (event: Event) => (event as DragEvent).dataTransfer?.types.includes("Files") === true;

export function databaseDecorations(state: EditorState, editor: object): DecorationSet {
  const { head } = state.selection;
  const decorations = (databaseBlockKey.getState(state) ?? []).flatMap(({ key, from, to }) => {
    const isEditing = head > from && head < to;
    return [
      Decoration.widget(from, () => hostOf(editor, key), { side: -1, key, stopEvent: (event) => !carriesFiles(event), ignoreSelection: true }),
      Decoration.node(from, to, { class: isEditing ? "database-source is-editing" : "database-source" }),
    ];
  });
  return DecorationSet.create(state.doc, decorations);
}

export function databaseBlockPlugin(editor: object) {
  return new Plugin<PlacedDatabaseBlock[]>({
    key: databaseBlockKey,
    state: {
      init: (_config, state) => findDatabaseBlocks(state.doc),
      apply: (transaction, previous, _oldState, newState) => (transaction.docChanged ? findDatabaseBlocks(newState.doc) : previous),
    },
    props: {
      decorations: (state) => databaseDecorations(state, editor),
    },
  });
}
