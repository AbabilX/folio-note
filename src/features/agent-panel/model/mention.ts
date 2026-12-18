export interface Mention {
  start: number;
  query: string;
}

interface Named {
  id: number;
  title: string;
  kind: string;
}

export function findMention(text: string, caret: number): Mention | null {
  const before = text.slice(0, caret);
  const match = /(^|\s)@([^\s@]*)$/.exec(before);
  if (!match) return null;
  return { start: caret - match[2].length - 1, query: match[2] };
}

export function removeMention(text: string, mention: Mention): string {
  return text.slice(0, mention.start) + text.slice(mention.start + mention.query.length + 1);
}

export function matchingPages<Node extends Named>(nodes: Node[], query: string, limit = 8): Node[] {
  const wanted = query.toLowerCase();
  return nodes
    .filter((node) => node.kind !== "folder")
    .filter((node) => node.title.toLowerCase().includes(wanted))
    .slice(0, limit);
}
