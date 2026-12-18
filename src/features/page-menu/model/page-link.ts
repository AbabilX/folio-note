const PREFIX = "cairn://page/";

export function pageLink(id: number): string {
  return `${PREFIX}${id}`;
}

export function pageIdFromLink(href: string): number | null {
  if (!href.startsWith(PREFIX)) return null;
  const rest = href.slice(PREFIX.length);
  return /^\d+$/.test(rest) ? Number(rest) : null;
}
