import { dateParts, daysBetween, weekdayIndex } from "../../../components/month-picker/model/calendar-date";
import { MONTH_NAMES, WEEKDAY_NAMES } from "../../../components/month-picker/model/month-names";

const NEAR_DAYS: Record<number, string> = { [-1]: "Yesterday", 0: "Today", 1: "Tomorrow" };

export function dateLabel(date: string, today: string): string {
  const distance = daysBetween(today, date);
  if (distance in NEAR_DAYS) return NEAR_DAYS[distance];
  if (distance > 1 && distance <= 6) return WEEKDAY_NAMES[weekdayIndex(date)];
  const { year, month, day } = dateParts(date);
  const short = `${day} ${MONTH_NAMES[month - 1].slice(0, 3)}`;
  return year === dateParts(today).year ? short : `${short} ${year}`;
}
