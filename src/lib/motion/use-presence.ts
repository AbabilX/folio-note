import { useEffect, useState } from "react";
import { motionTime, wantsLessMotion } from "./motion";

export function usePresence(open: boolean) {
  const [mounted, setMounted] = useState(open);

  useEffect(() => {
    if (open) {
      setMounted(true);
      return;
    }
    const timer = window.setTimeout(() => setMounted(false), motionTime(wantsLessMotion()));
    return () => window.clearTimeout(timer);
  }, [open]);

  return { shown: open || mounted, leaving: !open && mounted };
}
