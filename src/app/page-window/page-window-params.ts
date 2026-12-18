export interface PageWindowParams {
  pageId: number;
  spaceId: number;
}

function wholeNumber(value: string | null): number | null {
  return value !== null && /^\d+$/.test(value) ? Number(value) : null;
}

export function pageWindowParams(search: string): PageWindowParams | null {
  const params = new URLSearchParams(search);
  const pageId = wholeNumber(params.get("page"));
  const spaceId = wholeNumber(params.get("space"));
  return pageId === null || spaceId === null ? null : { pageId, spaceId };
}
