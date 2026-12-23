const KEY = "folio-database-views";

export function parseLastViews(raw: string | null): Record<string, number> {
  try {
    const found: unknown = JSON.parse(raw ?? "{}");
    if (found === null || typeof found !== "object" || Array.isArray(found)) return {};
    return Object.fromEntries(Object.entries(found).filter(([, viewId]) => Number.isInteger(viewId)));
  } catch {
    return {};
  }
}

function read(): Record<string, number> {
  return parseLastViews(typeof localStorage === "undefined" ? null : localStorage.getItem(KEY));
}

export function lastViewOf(databaseId: number): number | null {
  return read()[databaseId] ?? null;
}

export function rememberView(databaseId: number, viewId: number) {
  if (typeof localStorage === "undefined") return;
  localStorage.setItem(KEY, JSON.stringify({ ...read(), [databaseId]: viewId }));
}
