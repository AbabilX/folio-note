export interface TextBlock {
  text: string;
  start: number;
}

export interface Match {
  from: number;
  to: number;
}

export function lowerKeepingLength(text: string): string {
  let lowered = "";
  for (const character of text) {
    const lower = character.toLowerCase();
    lowered += lower.length === character.length ? lower : character;
  }
  return lowered;
}

function matchesInBlock(block: TextBlock, query: string, caseSensitive: boolean): Match[] {
  const haystack = caseSensitive ? block.text : lowerKeepingLength(block.text);
  const found: Match[] = [];
  let index = haystack.indexOf(query);
  while (index !== -1) {
    found.push({ from: block.start + index, to: block.start + index + query.length });
    index = haystack.indexOf(query, index + query.length);
  }
  return found;
}

export function findMatches(blocks: TextBlock[], query: string, caseSensitive: boolean): Match[] {
  if (!query) return [];
  const needle = caseSensitive ? query : lowerKeepingLength(query);
  return blocks.flatMap((block) => matchesInBlock(block, needle, caseSensitive));
}

export function stepIndex(current: number, count: number, step: 1 | -1): number {
  if (count === 0) return -1;
  return (current + step + count) % count;
}

export function matchNearPosition(matches: Match[], position: number): number {
  if (matches.length === 0) return -1;
  const index = matches.findIndex((match) => match.from >= position);
  return index === -1 ? 0 : index;
}

export function formatMatchCount(current: number, total: number): string {
  return total === 0 ? "0/0" : `${current + 1}/${total}`;
}
