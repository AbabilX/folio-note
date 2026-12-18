const PAGE_LINK_PATTERN = /^(?:folio|cairn):\/\/page\/([1-9]\d*)$/;
const OLD_AND_NEW_SCHEMES = ["folio:", "cairn:"];

export function mentionHref(pageId: number): string {
  return `folio://page/${pageId}`;
}

export function pageIdFromMentionHref(href: string): number | null {
  const match = PAGE_LINK_PATTERN.exec(href);
  if (!match) return null;
  const pageId = Number(match[1]);
  return Number.isSafeInteger(pageId) ? pageId : null;
}

export function isFolioHref(href: string): boolean {
  const lower = href.trim().toLowerCase();
  return OLD_AND_NEW_SCHEMES.some((scheme) => lower.startsWith(scheme));
}
