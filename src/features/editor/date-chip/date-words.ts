import { addDays, dateParts, isRealDate, isoDate, weekdayIndex } from "../../../components/month-picker/model/calendar-date";
import { MONTH_NAMES, WEEKDAY_NAMES } from "../../../components/month-picker/model/month-names";

const ENGLISH_DAYS: [string, number][] = [["today", 0], ["tomorrow", 1], ["yesterday", -1]];
const BANGLA_DAYS = new Map([["আজ", 0], ["কাল", 1], ["পরশু", 2]]);
const SHORTEST_WORD = 3;
const MOST_DAYS_AHEAD = 3650;
const YEARS_TO_SEARCH = 8;

function nameIndex(names: string[], word: string): number {
  if (word.length < SHORTEST_WORD) return -1;
  return names.findIndex((name) => name.toLowerCase().startsWith(word));
}

function relativeDay(words: string, today: string): string[] {
  const bangla = BANGLA_DAYS.get(words);
  if (bangla !== undefined) return [addDays(today, bangla)];
  if (words.length < SHORTEST_WORD) return [];
  return ENGLISH_DAYS.filter(([name]) => name.startsWith(words)).map(([, days]) => addDays(today, days));
}

function weekday(words: string, today: string): string[] {
  const next = /^next ([a-z]+)$/.exec(words);
  const word = next ? next[1] : words;
  if (!next && word.length < SHORTEST_WORD) return [];
  const index = WEEKDAY_NAMES.findIndex((name) => name.toLowerCase().startsWith(word));
  if (index < 0) return [];
  const ahead = (index - weekdayIndex(today) + 7) % 7 || 7;
  return [addDays(today, ahead)];
}

function comingDate(month: number, day: number, today: string): string[] {
  const { year } = dateParts(today);
  for (let step = 0; step <= YEARS_TO_SEARCH; step += 1) {
    const date = isoDate(year + step, month, day);
    if (isRealDate(date) && date >= today) return [date];
  }
  return [];
}

function dayAndMonth(words: string, today: string): string[] {
  const match = /^(?:(\d{1,2}) ([a-z]+)|([a-z]+) (\d{1,2}))(?: (\d{4}))?$/.exec(words);
  if (!match) return [];
  const [, dayFirst, monthSecond, monthFirst, daySecond, year] = match;
  const month = nameIndex(MONTH_NAMES, monthSecond ?? monthFirst) + 1;
  const day = Number(dayFirst ?? daySecond);
  if (month === 0 || day === 0) return [];
  if (!year) return comingDate(month, day, today);
  const date = isoDate(Number(year), month, day);
  return isRealDate(date) ? [date] : [];
}

function inDays(words: string, today: string): string[] {
  const match = /^in (\d+) days?$/.exec(words);
  const days = match ? Number(match[1]) : NaN;
  return days <= MOST_DAYS_AHEAD ? [addDays(today, days)] : [];
}

function exactDate(words: string): string[] {
  return isRealDate(words) ? [words] : [];
}

export function datesForWords(typed: string, today: string): string[] {
  const words = typed.normalize("NFC").trim().toLowerCase().replace(/\s+/g, " ");
  const readers = [exactDate, relativeDay, weekday, dayAndMonth, inDays];
  for (const read of readers) {
    const dates = read(words, today);
    if (dates.length > 0) return dates;
  }
  return [];
}
