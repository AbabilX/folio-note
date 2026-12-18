const PREFIX = "folio://page/";
const OLD_PREFIX = "cairn://page/";

export function pageLink(id: number): string {
  return `${PREFIX}${id}`;
}

export function pageIdFromLink(href: string): number | null {
  const prefix = [PREFIX, OLD_PREFIX].find((start) => href.startsWith(start));
  if (!prefix) return null;
  const rest = href.slice(prefix.length);
  return /^\d+$/.test(rest) ? Number(rest) : null;
}
