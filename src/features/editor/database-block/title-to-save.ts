const NO_TITLE = "Untitled";

export function titleToSave(typed: string, current: string): string | null {
  const title = typed.trim() || NO_TITLE;
  return title === current ? null : title;
}
