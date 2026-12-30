import { chooseItem } from "./item-chooser";
import { linkClick } from "./link-click";
import { openInNewTab } from "./open-in-new-tab";

function opensSafely(link: Element): boolean {
  return link instanceof HTMLAnchorElement && link.target === "_blank" && link.relList.contains("noopener") && link.relList.contains("noreferrer");
}

function clickedLink(link: Element) {
  return {
    href: link.getAttribute("href") ?? link.getAttribute("xlink:href"),
    opensSafely: opensSafely(link),
    isPageLink: link instanceof HTMLAnchorElement,
  };
}

/**
 * The last word on every click on a link, wherever it was drawn. A link inside
 * a diagram, for example, would open in place of the note without this.
 */
export function guardLinks(root: Document) {
  const checkClick = (event: MouseEvent) => {
    const link = event.target instanceof Element ? event.target.closest("a") : null;
    if (!link) return;
    const click = linkClick(clickedLink(link));
    if (click.do === "follow") return;
    event.preventDefault();
    if (click.do === "open") openInNewTab(click.address);
    if (click.do === "choose") chooseItem(click.item);
  };
  root.addEventListener("click", checkClick, true);
  root.addEventListener("auxclick", (event) => event.button === 1 && checkClick(event), true);
}
