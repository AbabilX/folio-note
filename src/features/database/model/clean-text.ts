const MOST_CHARACTERS = 2000;
const REFUSED = /[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g;
const HIDDEN_IN_NAMES = /[\u200b\ufeff]/g;

function withoutRefused(text: string): string {
  return text.replace(/\r\n?/g, "\n").replace(/\t/g, " ").replace(REFUSED, "");
}

function firstCharacters(text: string, count: number): string {
  return text.length <= count ? text : [...text].slice(0, count).join("");
}

export function cleanText(typed: string): string | null {
  const text = withoutRefused(typed);
  return text.trim() ? firstCharacters(text, MOST_CHARACTERS) : null;
}

export function cleanLine(typed: string): string {
  return withoutRefused(typed).replace(/\n+/g, " ").trim();
}

export function cleanName(typed: string, limit: number): string {
  const name = cleanLine(typed).replace(HIDDEN_IN_NAMES, "").replace(/\s+/g, " ").trim();
  return firstCharacters(name, limit).trim();
}
