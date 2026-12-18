import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { Plugin, PluginKey, type EditorState } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { useTreeStore } from "../../../stores/tree-store";
import { createMentionChip } from "./mention-chip";
import { mentionLabel } from "./mention-label";
import { findMentionRanges, type MentionRange } from "./mention-ranges";

interface MentionViewState {
  ranges: MentionRange[];
  decorations: DecorationSet;
}

export const mentionViewKey = new PluginKey<MentionViewState>("pageMentionView");

function buildState(doc: ProseMirrorNode): MentionViewState {
  const ranges = findMentionRanges(doc);
  const nodes = useTreeStore.getState().nodes;
  const decorations = ranges.flatMap((range) => {
    const label = mentionLabel(nodes, range.pageId);
    const key = `mention:${range.pageId}:${label.title}:${label.icon}:${label.missing}`;
    return [
      Decoration.widget(range.from, () => createMentionChip(range.pageId, label), { side: 1, key, ignoreSelection: true }),
      Decoration.inline(range.from, range.to, { class: "page-mention-source" }),
    ];
  });
  return { ranges, decorations: DecorationSet.create(doc, decorations) };
}

export function mentionRanges(state: EditorState): MentionRange[] {
  return mentionViewKey.getState(state)?.ranges ?? [];
}

export function mentionViewPlugin() {
  return new Plugin<MentionViewState>({
    key: mentionViewKey,
    state: {
      init: (_, state) => buildState(state.doc),
      apply: (transaction, previous, _, next) =>
        transaction.docChanged || transaction.getMeta(mentionViewKey) ? buildState(next.doc) : previous,
    },
    props: {
      decorations: (state) => mentionViewKey.getState(state)?.decorations,
    },
    view: (view) => {
      const unsubscribe = useTreeStore.subscribe((current, previous) => {
        if (current.nodes !== previous.nodes) view.dispatch(view.state.tr.setMeta(mentionViewKey, true));
      });
      return { destroy: unsubscribe };
    },
  });
}
