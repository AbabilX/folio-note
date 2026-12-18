export const MAX_NAME_LENGTH = 40;

export function nameProblem(name: string): string | null {
  const trimmed = name.trim();
  if (!trimmed) return "Please type your name";
  if (Array.from(trimmed).length > MAX_NAME_LENGTH) return `A name can be at most ${MAX_NAME_LENGTH} characters`;
  return null;
}

export function initialOf(name: string): string {
  const first = Array.from(name.trim())[0];
  return first ? first.toUpperCase() : "?";
}
