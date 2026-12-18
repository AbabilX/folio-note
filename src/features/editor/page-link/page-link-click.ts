import { Extension } from "@tiptap/react";
import { Plugin } from "@tiptap/pm/state";
import { isCairnHref, pageIdFromMentionHref } from "../page-mention/mention-href";
import { openMentionedPage } from "../page-mention/open-mentioned-page";

function mentionChipAt(target: EventTarget | null): HTMLElement | null {
  return (target as HTMLElement | null)?.closest?.<HTMLElement>("[data-mention-page-id]") ?? null;
}

function cairnLinkAt(target: EventTarget | null): string | null {
  const link = (target as HTMLElement | null)?.closest?.("a[href]");
  const href = link?.getAttribute("href") ?? "";
  return isCairnHref(href) ? href : null;
}

function openFromChip(event: MouseEvent): boolean {
  const chip = mentionChipAt(event.target);
  if (!chip || event.button !== 0) return false;
  event.preventDefault();
  openMentionedPage(Number(chip.dataset.mentionPageId), event.metaKey || event.ctrlKey);
  return true;
}

function openFromLink(event: MouseEvent): boolean {
  const href = cairnLinkAt(event.target);
  if (href === null) return false;
  event.preventDefault();
  const pageId = pageIdFromMentionHref(href);
  if (pageId !== null) openMentionedPage(pageId, event.metaKey || event.ctrlKey);
  return true;
}

export const PageLinkClick = Extension.create({
  name: "pageLinkClick",
  addProseMirrorPlugins() {
    return [
      new Plugin({
        props: {
          handleDOMEvents: {
            mousedown: (_view, event) => openFromChip(event),
            click: (_view, event) => openFromLink(event) || mentionChipAt(event.target) !== null,
          },
        },
      }),
    ];
  },
});
