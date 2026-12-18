export interface LastPage {
  spaceId: number;
  pageId: number;
}

export const LAST_PAGE_KEY = "cairn-last-page";

export function parseLastPage(raw: string | null): LastPage | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw);
    if (typeof value?.spaceId !== "number" || typeof value?.pageId !== "number") return null;
    return { spaceId: value.spaceId, pageId: value.pageId };
  } catch {
    return null;
  }
}
