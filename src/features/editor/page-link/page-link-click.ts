import { Extension } from "@tiptap/react";
import { Plugin } from "@tiptap/pm/state";
import { useTreeStore } from "../../../stores/tree-store";
import { pageIdFromLink } from "../../page-menu/model/page-link";

function openLinkedPage(target: EventTarget | null): boolean {
  const link = (target as HTMLElement | null)?.closest?.("a[href]");
  const pageId = link ? pageIdFromLink(link.getAttribute("href") ?? "") : null;
  if (pageId === null) return false;
  const tree = useTreeStore.getState();
  if (!tree.nodes.some((node) => node.id === pageId && node.kind === "page")) return false;
  tree.select(pageId);
  return true;
}

export const PageLinkClick = Extension.create({
  name: "pageLinkClick",
  addProseMirrorPlugins() {
    return [
      new Plugin({
        props: {
          handleClick: (_view, _position, event) => openLinkedPage(event.target),
        },
      }),
    ];
  },
});
