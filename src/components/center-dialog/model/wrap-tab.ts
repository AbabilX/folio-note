export function wrapTab(current: number, count: number, backwards: boolean): number | null {
  if (count === 0) return null;
  if (current < 0) return 0;
  if (!backwards && current === count - 1) return 0;
  if (backwards && current === 0) return count - 1;
  return null;
}
