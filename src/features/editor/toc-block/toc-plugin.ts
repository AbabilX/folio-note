import type { Node as DocNode } from "@tiptap/pm/model";
import { Plugin, PluginKey, type EditorState } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { readHeadings, type OutlineHeading } from "../page-outline/outline-headings";
import { isTocMarkerText } from "./toc-marker";
import { buildTocWidget } from "./toc-widget";

const tocPluginKey = new PluginKey<DecorationSet>("table-of-contents");

function isTocMarker(node: DocNode): boolean {
  return node.type.name === "paragraph" && node.childCount === 1 && node.firstChild!.isText && isTocMarkerText(node.textContent);
}

function widgetKey(headings: OutlineHeading[]): string {
  return `toc:${headings.map((heading) => `${heading.level}${heading.text}`).join("\u0000")}`;
}

function markerDecorations(state: EditorState): DecorationSet {
  const decorations: Decoration[] = [];
  const headings = readHeadings(state.doc);
  const { head } = state.selection;
  state.doc.descendants((node, position) => {
    if (!isTocMarker(node)) return !node.isTextblock;
    const end = position + node.nodeSize;
    const editing = head > position && head < end;
    decorations.push(
      Decoration.widget(position, (view, getPos) => buildTocWidget(view, getPos, headings), {
        side: -1,
        key: widgetKey(headings),
        stopEvent: () => true,
        ignoreSelection: true,
      }),
      Decoration.node(position, end, { class: editing ? "toc-marker is-editing" : "toc-marker" }),
    );
    return false;
  });
  return DecorationSet.create(state.doc, decorations);
}

export function createTocPlugin() {
  return new Plugin<DecorationSet>({
    key: tocPluginKey,
    state: {
      init: (_config, state) => markerDecorations(state),
      apply: (transaction, previous, _oldState, newState) => {
        if (!transaction.docChanged && !transaction.selectionSet) return previous;
        return markerDecorations(newState);
      },
    },
    props: {
      decorations: (state) => tocPluginKey.getState(state),
    },
  });
}
