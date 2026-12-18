const FENCE_LINE = /^ {0,3}(`{3,}|~{3,})(.*)$/;

export function nextFenceState(line: string, openFence: string | null): string | null {
  const match = FENCE_LINE.exec(line);
  if (!match) return openFence;
  const marker = match[1];
  if (openFence === null) return marker;
  const closes = marker[0] === openFence[0] && marker.length >= openFence.length && match[2].trim() === "";
  return closes ? null : openFence;
}

export function isBlankLine(line: string | undefined): boolean {
  return line === undefined || line.trim() === "";
}

export function linesOutsideFences(lines: string[], from: number): number[] {
  const found: number[] = [];
  let openFence: string | null = null;
  for (let index = from; index < lines.length; index += 1) {
    const before = openFence;
    openFence = nextFenceState(lines[index], openFence);
    if (before === null && openFence === null) found.push(index);
  }
  return found;
}
