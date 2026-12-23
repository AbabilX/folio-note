function utcTime(value: string): number | null {
  const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!parts) return null;
  const [year, month, day] = parts.slice(1).map(Number);
  if (year < 1900 || year > 2999) return null;
  const time = Date.UTC(year, month - 1, day);
  return new Date(time).toISOString().startsWith(value) ? time : null;
}

export function isCalendarDate(value: string): boolean {
  return utcTime(value) !== null;
}

export function formatDate(value: string, locale?: string): string {
  const time = utcTime(value);
  if (time === null) return value;
  return new Intl.DateTimeFormat(locale, { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" }).format(time);
}
