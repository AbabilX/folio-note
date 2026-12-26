import { openExternalLink } from "./open-external-link";

type LinkClick = Pick<MouseEvent, "button" | "detail" | "metaKey" | "ctrlKey">;

export function clickOpensLink(event: LinkClick, textSelected: boolean): boolean {
  if (event.button !== 0 || event.detail > 1) return false;
  return event.metaKey || event.ctrlKey || !textSelected;
}

function hasSelectedText(): boolean {
  return window.getSelection()?.isCollapsed === false;
}

export function openClickedWebLink(event: MouseEvent): boolean {
  const link = (event.target as HTMLElement | null)?.closest?.("a[href]");
  if (!link || !clickOpensLink(event, hasSelectedText())) return false;
  if (!openExternalLink(link.getAttribute("href") ?? "")) return false;
  event.preventDefault();
  return true;
}
