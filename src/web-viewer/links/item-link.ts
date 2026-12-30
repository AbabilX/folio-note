const PREFIX = "folio://item/";
const INDEX = /^folio:\/\/item\/(0|[1-9]\d{0,2})$/;

/** The most pages and files a shared folder can have. Rust keeps the same number (crates/folio-share/src/limits.rs). */
export const MAX_ITEMS = 5;

/** The address of another item of the same shared folder (FOLIO_SHARE.md, section 4.1). */
export function itemLink(index: number): string {
  return `${PREFIX}${index}`;
}

/** The index of the item an address names, or null when the folder has no such item. */
export function itemOfLink(link: unknown, items: number): number | null {
  const found = typeof link === "string" && !link.endsWith("\n") ? INDEX.exec(link) : null;
  const index = found ? Number(found[1]) : items;
  return index < items ? index : null;
}
