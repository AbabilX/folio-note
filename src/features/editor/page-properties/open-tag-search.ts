import { OPEN_SWITCHER_EVENT } from "../../quick-switcher/use-switcher-triggers";

export function openTagSearch(tag: string, spaceId: number | null) {
  window.dispatchEvent(new CustomEvent(OPEN_SWITCHER_EVENT, { detail: { query: `#${tag}`, spaceId } }));
}
