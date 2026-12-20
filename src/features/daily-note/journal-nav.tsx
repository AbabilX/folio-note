import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons";
import type { TreeNode } from "../../lib/types";
import { useTreeStore } from "../../stores/tree-store";
import { journalDate } from "./model/journal-page";
import { shiftDate } from "./model/local-clock";
import { openDailyNote } from "./open-daily-note";

export function JournalNav({ node }: { node: TreeNode }) {
  const date = useTreeStore((state) => journalDate(state.nodes, node));
  if (!date) return null;

  return (
    <>
      <button className="page-action page-action-icon" title="Previous day" onClick={() => void openDailyNote(shiftDate(date, -1))}>
        <HugeiconsIcon icon={ArrowLeft01Icon} size={16} strokeWidth={1.7} />
      </button>
      <button className="page-action page-action-icon" title="Next day" onClick={() => void openDailyNote(shiftDate(date, 1))}>
        <HugeiconsIcon icon={ArrowRight01Icon} size={16} strokeWidth={1.7} />
      </button>
    </>
  );
}
