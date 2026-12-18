import { useEffect, useState } from "react";

const LEAVE_TIME = 220;

function leaveTime() {
  return document.documentElement.classList.contains("reduce-motion") ? 0 : LEAVE_TIME;
}

export function usePresence(open: boolean) {
  const [mounted, setMounted] = useState(open);

  useEffect(() => {
    if (open) {
      setMounted(true);
      return;
    }
    const timer = window.setTimeout(() => setMounted(false), leaveTime());
    return () => window.clearTimeout(timer);
  }, [open]);

  return { shown: open || mounted, leaving: !open && mounted };
}
