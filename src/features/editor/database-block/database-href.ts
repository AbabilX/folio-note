export interface DatabaseLink {
  databaseId: number;
  viewId: number | null;
}

const DATABASE_LINK = /^folio:\/\/database\/([1-9]\d*)(?:\?([^#]*))?$/;

function readId(text: string | null): number | null {
  const id = /^[1-9]\d*$/.test(text ?? "") ? Number(text) : NaN;
  return Number.isSafeInteger(id) ? id : null;
}

export function databaseHref(databaseId: number, viewId: number | null = null): string {
  return `folio://database/${databaseId}${viewId === null ? "" : `?view=${viewId}`}`;
}

export function databaseLinkOf(href: string): DatabaseLink | null {
  const match = DATABASE_LINK.exec(href);
  const databaseId = match && readId(match[1]);
  if (!match || !databaseId) return null;
  return { databaseId, viewId: readId(new URLSearchParams(match[2]).get("view")) };
}
