const PAGE_LINK_PATTERN = /^cairn:\/\/page\/([1-9]\d*)$/;

export function mentionHref(pageId: number): string {
  return `cairn://page/${pageId}`;
}

export function pageIdFromMentionHref(href: string): number | null {
  const match = PAGE_LINK_PATTERN.exec(href);
  if (!match) return null;
  const pageId = Number(match[1]);
  return Number.isSafeInteger(pageId) ? pageId : null;
}

export function isCairnHref(href: string): boolean {
  return href.trim().toLowerCase().startsWith("cairn:");
}
