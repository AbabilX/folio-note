import { useEffect, useState } from "react";
import { localDate } from "../daily-note/model/local-clock";

const DAY_CHECK_MS = 60_000;

export function useToday(): string {
  const [today, setToday] = useState(() => localDate(new Date()));

  useEffect(() => {
    const timer = setInterval(() => setToday(localDate(new Date())), DAY_CHECK_MS);
    return () => clearInterval(timer);
  }, []);

  return today;
}
