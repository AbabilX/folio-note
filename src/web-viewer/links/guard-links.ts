import { openInNewTab } from "./open-in-new-tab";
import { safeLink } from "./safe-link";

function opensSafely(link: Element): boolean {
  return link instanceof HTMLAnchorElement && link.target === "_blank" && link.relList.contains("noopener") && link.relList.contains("noreferrer");
}

function linkAddress(link: Element): string | null {
  return safeLink(link.getAttribute("href") ?? link.getAttribute("xlink:href"));
}

/**
 * The last word on every click on a link, wherever it was drawn. A link inside
 * a diagram, for example, would open in place of the note without this.
 */
export function guardLinks(root: Document) {
  const checkClick = (event: MouseEvent) => {
    const link = event.target instanceof Element ? event.target.closest("a") : null;
    if (!link) return;
    const address = linkAddress(link);
    if (address && opensSafely(link)) return;
    event.preventDefault();
    if (address) openInNewTab(address);
  };
  root.addEventListener("click", checkClick, true);
  root.addEventListener("auxclick", (event) => event.button === 1 && checkClick(event), true);
}
