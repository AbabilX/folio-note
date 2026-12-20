const DATE_TITLE = /^(\d{4})-(\d{2})-(\d{2})$/;

function two(value: number): string {
  return String(value).padStart(2, "0");
}

export function localDate(now: Date): string {
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

export function localTime(now: Date): string {
  return `${two(now.getHours())}:${two(now.getMinutes())}`;
}

function parseDate(text: string): Date | null {
  const match = DATE_TITLE.exec(text);
  if (!match) return null;
  const [year, month, day] = [Number(match[1]), Number(match[2]) - 1, Number(match[3])];
  const date = new Date(Date.UTC(year, month, day));
  const same = date.getUTCFullYear() === year && date.getUTCMonth() === month && date.getUTCDate() === day;
  return same ? date : null;
}

export function isDateTitle(text: string): boolean {
  return parseDate(text) !== null;
}

export function shiftDate(text: string, days: number): string {
  const date = parseDate(text);
  if (!date) return text;
  date.setUTCDate(date.getUTCDate() + days);
  return `${date.getUTCFullYear()}-${two(date.getUTCMonth() + 1)}-${two(date.getUTCDate())}`;
}
