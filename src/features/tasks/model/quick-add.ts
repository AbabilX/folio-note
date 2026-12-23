import { isRealDate } from "../../../components/month-picker/model/calendar-date";
import { datesForWords } from "../../editor/date-chip/date-words";

export interface QuickTask {
  text: string;
  date: string | null;
}

const LONGEST_DATE_WORDS = 4;
const WHOLE_WORDS = new Set([
  "today", "tomorrow", "yesterday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday", "আজ", "কাল", "পরশু",
]);

function isClearDate(words: string[]): boolean {
  if (words.length > 1 || words[0].startsWith("@")) return true;
  return isRealDate(words[0]) || WHOLE_WORDS.has(words[0].normalize("NFC").toLowerCase());
}

export function parseQuickAdd(typed: string, today: string): QuickTask {
  const words = typed.split(/\s+/).filter(Boolean);
  for (let count = Math.min(LONGEST_DATE_WORDS, words.length - 1); count > 0; count -= 1) {
    const tail = words.slice(-count);
    const [date] = datesForWords(tail.join(" ").replace(/^@/, ""), today);
    if (date && isClearDate(tail)) return { text: words.slice(0, -count).join(" "), date };
  }
  return { text: words.join(" "), date: null };
}
