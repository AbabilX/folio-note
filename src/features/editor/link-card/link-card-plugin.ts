import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { Plugin, PluginKey, type EditorState, type Transaction } from "@tiptap/pm/state";
import { Decoration, DecorationSet, type EditorView } from "@tiptap/pm/view";
import { createLinkCard } from "./link-card-element";
import { findLinkCardParagraphs, selectionTouches, type LinkCardParagraph } from "./link-card-paragraphs";
import { openExternalLink } from "./open-external-link";

interface LinkCardState {
  paragraphs: LinkCardParagraph[];
  /** The selection from before the mouse button went down, while it is down. */
  held: { from: number; to: number } | null;
}

const PRESS_ENDS = ["mouseup", "dragend", "contextmenu", "blur"];

export const linkCardKey = new PluginKey<LinkCardState>("linkCard");

/**
 * A card and its plain text differ in height. While the mouse button is down
 * every card keeps its look, or the link under the pointer would move away
 * and the click would miss it.
 */
export function holdCards(state: EditorState, hold: boolean): Transaction {
  return state.tr.setMeta(linkCardKey, hold).setMeta("addToHistory", false);
}

function nextHeld(transaction: Transaction, previous: LinkCardState["held"], before: EditorState): LinkCardState["held"] {
  const hold = transaction.getMeta(linkCardKey) as boolean | undefined;
  if (hold === true) return { from: before.selection.from, to: before.selection.to };
  if (hold === false || !previous) return null;
  return { from: transaction.mapping.map(previous.from), to: transaction.mapping.map(previous.to) };
}

function letGoWhenPressEnds(view: EditorView) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const release = () => {
    if (!linkCardKey.getState(view.state)?.held) return;
    clearTimeout(timer);
    // After the click, which comes right behind the mouseup.
    timer = setTimeout(() => view.dispatch(holdCards(view.state, false)));
  };
  PRESS_ENDS.forEach((name) => window.addEventListener(name, release));
  return {
    destroy() {
      clearTimeout(timer);
      PRESS_ENDS.forEach((name) => window.removeEventListener(name, release));
    },
  };
}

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
  const { paragraphs = [], held = null } = linkCardKey.getState(state) ?? {};
  const { from, to } = held ?? state.selection;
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

function pressInPage(view: EditorView, event: MouseEvent): boolean {
  if (openFromCard(event)) return true;
  if (event.button === 0 && linkCardKey.getState(view.state)?.paragraphs.length) view.dispatch(holdCards(view.state, true));
  return false;
}

export function linkCardPlugin() {
  return new Plugin<LinkCardState>({
    key: linkCardKey,
    state: {
      init: (_, state) => ({ paragraphs: findLinkCardParagraphs(state.doc as ProseMirrorNode), held: null }),
      apply: (transaction, previous, before, next) => ({
        paragraphs: transaction.docChanged ? findLinkCardParagraphs(next.doc) : previous.paragraphs,
        held: nextHeld(transaction, previous.held, before),
      }),
    },
    props: {
      decorations: buildDecorations,
      handleDOMEvents: {
        mousedown: pressInPage,
        click: (_view, event) => cardHrefAt(event.target) !== null,
      },
    },
    view: letGoWhenPressEnds,
  });
}
