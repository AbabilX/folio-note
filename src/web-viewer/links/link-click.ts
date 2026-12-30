import { itemOfLink, MAX_ITEMS } from "./item-link";
import { safeLink } from "./safe-link";

export interface ClickedLink {
  href: string | null;
  /** Opens a new tab by itself and tells it nothing about this page. */
  opensSafely: boolean;
  /** A link of the page's text, not one drawn inside a diagram. */
  isPageLink: boolean;
}

export type LinkClick = { do: "follow" } | { do: "open"; address: string } | { do: "choose"; item: number } | { do: "nothing" };

/** An item address only ever chooses an item of this folder: it is never opened. */
export function linkClick({ href, opensSafely, isPageLink }: ClickedLink): LinkClick {
  const item = isPageLink ? itemOfLink(href, MAX_ITEMS) : null;
  if (item !== null) return { do: "choose", item };
  const address = safeLink(href);
  if (!address) return { do: "nothing" };
  return opensSafely ? { do: "follow" } : { do: "open", address };
}
