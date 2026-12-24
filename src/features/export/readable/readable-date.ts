import { dateParts, isRealDate } from "../../../components/month-picker/model/calendar-date";
import { MONTH_NAMES } from "../../../components/month-picker/model/month-names";
import { DATE_IN_TEXT } from "../../editor/date-chip/date-ranges";

export function readableDate(date: string): string {
  const { year, month, day } = dateParts(date);
  return `${day} ${MONTH_NAMES[month - 1].slice(0, 3)} ${year}`;
}

export function withReadableDates(text: string): string {
  return text.replace(DATE_IN_TEXT, (found, date: string) => (isRealDate(date) ? readableDate(date) : found));
}
