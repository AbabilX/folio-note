import { useEffect, useState } from "react";
import type { SaveStatus } from "../hooks/save-scheduler";

const TICK = 60_000;

export function useEditedAt(updatedAt: number, status: SaveStatus): number {
  const [savedAt, setSavedAt] = useState(0);
  const [, setTick] = useState(0);

  useEffect(() => {
    if (status === "saved") setSavedAt(Date.now());
  }, [status]);

  useEffect(() => {
    const timer = setInterval(() => setTick((tick) => tick + 1), TICK);
    return () => clearInterval(timer);
  }, []);

  return Math.max(updatedAt, savedAt);
}
