export const COLLAPSE_ABOVE = 5;

export function startsCollapsed(count: number): boolean {
  return count > COLLAPSE_ABOVE;
}

export function linkedFromLabel(count: number, more: boolean): string {
  return `Linked from (${count}${more ? "+" : ""})`;
}
