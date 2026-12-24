import type { HoverIntent } from "./hover-intent";

const PAGE_LINKS = "[data-mention-page-id]:not(.page-mention-missing), [data-preview-page-id]";
const DISMISSERS = ["scroll", "keydown", "pointerdown", "blur"];

export function watchPageHover(root: HTMLElement, intent: HoverIntent<Element>) {
  let link: Element | null = null;

  function over(event: PointerEvent) {
    if (event.pointerType === "touch" || event.buttons !== 0) return;
    const found = (event.target as Element).closest(PAGE_LINKS);
    if (!found) return;
    link = found;
    intent.enter(found);
  }

  function out(event: PointerEvent) {
    if (!link || link.contains(event.relatedTarget as Node | null)) return;
    link = null;
    intent.leave();
  }

  root.addEventListener("pointerover", over);
  root.addEventListener("pointerout", out);
  for (const type of DISMISSERS) window.addEventListener(type, intent.dismiss, true);
  return () => {
    root.removeEventListener("pointerover", over);
    root.removeEventListener("pointerout", out);
    for (const type of DISMISSERS) window.removeEventListener(type, intent.dismiss, true);
    intent.leave();
  };
}
