import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { Plugin, PluginKey, type EditorState } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { createLinkCard } from "./link-card-element";
import { findLinkCardParagraphs, selectionTouches, type LinkCardParagraph } from "./link-card-paragraphs";
import { openExternalLink } from "./open-external-link";

export const linkCardKey = new PluginKey<LinkCardParagraph[]>("linkCard");

function cardDecorations(paragraph: LinkCardParagraph): Decoration[] {
  const { from, to, info } = paragraph;
  const key = `link-card:${info.href}:${info.title}:${info.domain}`;
  return [
    Decoration.node(from, to, { class: "link-card-paragraph" }),
    Decoration.widget(from + 1, () => createLinkCard(info), { side: -1, key, ignoreSelection: true }),
    Decoration.inline(from + 1, to - 1, { class: "link-card-source" }),
  ];
}

function buildDecorations(state: EditorState): DecorationSet {
  const { from, to } = state.selection;
  const paragraphs = linkCardKey.getState(state) ?? [];
  const shown = paragraphs.filter((paragraph) => !selectionTouches(paragraph, from, to));
  return DecorationSet.create(state.doc, shown.flatMap(cardDecorations));
}

function cardHrefAt(target: EventTarget | null): string | null {
  const card = (target as HTMLElement | null)?.closest?.<HTMLElement>("[data-link-card-href]");
  return card?.dataset.linkCardHref ?? null;
}

function openFromCard(event: MouseEvent): boolean {
  const href = cardHrefAt(event.target);
  if (href === null || event.button !== 0) return false;
  event.preventDefault();
  openExternalLink(href);
  return true;
}

export function linkCardPlugin() {
  return new Plugin<LinkCardParagraph[]>({
    key: linkCardKey,
    state: {
      init: (_, state) => findLinkCardParagraphs(state.doc as ProseMirrorNode),
      apply: (transaction, previous, _, next) => (transaction.docChanged ? findLinkCardParagraphs(next.doc) : previous),
    },
    props: {
      decorations: buildDecorations,
      handleDOMEvents: {
        mousedown: (_view, event) => openFromCard(event),
        click: (_view, event) => cardHrefAt(event.target) !== null,
      },
    },
  });
}
