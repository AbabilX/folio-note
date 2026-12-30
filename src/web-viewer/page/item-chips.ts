import { Extension } from "@tiptap/core";
import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { Plugin } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { createMentionChip } from "../../features/editor/page-mention/mention-chip";
import { findMentionRanges } from "../../features/editor/page-mention/mention-ranges";
import "../../features/editor/page-mention/page-mention.css";
import { itemLink, itemOfLink } from "../links/item-link";

/** What a link to an item shows: the name and icon it has now, as in the app. */
export interface ItemLabel {
  title: string;
  icon: string;
}

/** A real link, so that it works by keyboard too. links/guard-links.ts takes its clicks. */
function chipLink(item: number, { title, icon }: ItemLabel): HTMLAnchorElement {
  const chip = createMentionChip(item, { title: title.trim() || "Untitled", icon, missing: false });
  const link = document.createElement("a");
  link.className = chip.className;
  link.href = itemLink(item);
  link.append(...chip.childNodes);
  return link;
}

function chipsIn(doc: ProseMirrorNode, labels: ItemLabel[]): DecorationSet {
  const ranges = findMentionRanges(doc, (href) => itemOfLink(href, labels.length));
  const decorations = ranges.flatMap(({ from, to, pageId: item }) => [
    Decoration.widget(from, () => chipLink(item, labels[item]), { side: 1, ignoreSelection: true }),
    Decoration.inline(from, to, { class: "page-mention-source" }),
  ]);
  return DecorationSet.create(doc, decorations);
}

/** Links between the items of a shared folder, drawn as the app draws links between pages. */
export const ItemChips = Extension.create<{ labels: ItemLabel[] }>({
  name: "itemChips",
  addOptions: () => ({ labels: [] }),
  addProseMirrorPlugins() {
    const { labels } = this.options;
    return [
      new Plugin<DecorationSet>({
        state: {
          init: (_, state) => chipsIn(state.doc, labels),
          // The page is never changed.
          apply: (_, chips) => chips,
        },
        props: {
          decorations(state) {
            return this.getState(state);
          },
        },
      }),
    ];
  },
});
