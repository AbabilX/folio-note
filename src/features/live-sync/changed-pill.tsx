import { ArrowDown01Icon, ArrowUp01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useEffect } from "react";
import { wantsLessMotion } from "../../lib/motion/motion";
import type { ChangedSpot } from "./apply-live-content";

const PILL_MILLIS = 6000;

interface ChangedPillProps {
  spot: ChangedSpot;
  onDone: () => void;
}

function useHideWhenSeen(spot: ChangedSpot, onDone: () => void) {
  useEffect(() => {
    const timer = setTimeout(onDone, PILL_MILLIS);
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) onDone();
      },
      { root: spot.element.closest(".page-editor") },
    );
    observer.observe(spot.element);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, [spot, onDone]);
}

export function ChangedPill({ spot, onDone }: ChangedPillProps) {
  useHideWhenSeen(spot, onDone);
  const below = spot.direction === "below";

  function jump() {
    spot.element.scrollIntoView({ block: "center", behavior: wantsLessMotion() ? "auto" : "smooth" });
    onDone();
  }

  return (
    <div className="live-pill-dock">
      <button type="button" className="live-pill" onClick={jump}>
        {below ? "Changed below" : "Changed above"}
        <HugeiconsIcon icon={below ? ArrowDown01Icon : ArrowUp01Icon} size={14} strokeWidth={1.8} />
      </button>
    </div>
  );
}
