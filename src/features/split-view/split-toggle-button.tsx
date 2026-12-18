import { HugeiconsIcon } from "@hugeicons/react";
import { LayoutTwoColumnIcon } from "@hugeicons/core-free-icons";
import { usePanesStore } from "../../stores/panes-store";

export function SplitToggleButton({ className }: { className: string }) {
  const sideOpen = usePanesStore((state) => state.sideOpen);
  const toggleSide = usePanesStore((state) => state.toggleSide);

  return (
    <button
      className={`${className}${sideOpen ? ` ${className}-on` : ""}`}
      title={sideOpen ? "Hide side pane (⌘\\)" : "Show side pane (⌘\\)"}
      aria-pressed={sideOpen}
      onClick={toggleSide}
    >
      <HugeiconsIcon icon={LayoutTwoColumnIcon} size={16} strokeWidth={1.6} />
    </button>
  );
}
