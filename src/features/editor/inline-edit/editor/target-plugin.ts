import { Plugin, PluginKey, type EditorState } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import type { Editor } from "@tiptap/react";

export interface EditTarget {
  from: number;
  to: number;
  struck: boolean;
}

type TargetMeta = { target: EditTarget | null };

export const inlineEditKey = new PluginKey<EditTarget | null>("inlineEditTarget");

function mapTarget(target: EditTarget | null, state: EditorState, mapping: { map: (pos: number, assoc?: number) => number }): EditTarget | null {
  if (!target) return null;
  const from = mapping.map(target.from, 1);
  const to = mapping.map(target.to, -1);
  if (to < from || to > state.doc.content.size) return null;
  return { ...target, from, to };
}

export function inlineEditPlugin(): Plugin<EditTarget | null> {
  return new Plugin<EditTarget | null>({
    key: inlineEditKey,
    state: {
      init: () => null,
      apply(tr, value, _old, state) {
        const meta = tr.getMeta(inlineEditKey) as TargetMeta | undefined;
        if (meta) return meta.target;
        return tr.docChanged ? mapTarget(value, state, tr.mapping) : value;
      },
    },
    props: {
      decorations(state) {
        const target = inlineEditKey.getState(state);
        if (!target || target.from === target.to) return null;
        const className = target.struck ? "inline-edit-target inline-edit-old" : "inline-edit-target";
        return DecorationSet.create(state.doc, [Decoration.inline(target.from, target.to, { class: className })]);
      },
    },
  });
}

export function setEditTarget(editor: Editor, target: EditTarget | null): void {
  const tr = editor.state.tr.setMeta(inlineEditKey, { target }).setMeta("addToHistory", false);
  editor.view.dispatch(tr);
}

export function currentEditTarget(editor: Editor): EditTarget | null {
  return inlineEditKey.getState(editor.state) ?? null;
}
