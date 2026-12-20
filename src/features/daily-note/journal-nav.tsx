import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { useShallow } from "zustand/react/shallow";
import type { TreeNode } from "../../lib/types";
import { useTreeStore } from "../../stores/tree-store";
import { journalDate, journalNeighbors } from "./model/journal-page";
import { localDate } from "./model/local-clock";
import { openDailyNote } from "./open-daily-note";
import "./journal-nav.css";

function openExisting(id: number | null) {
  if (id !== null) useTreeStore.getState().select(id);
}

export function JournalNav({ node }: { node: TreeNode }) {
  const steps = useTreeStore(
    useShallow((state) => (journalDate(state.nodes, node) ? journalNeighbors(state.nodes, node, localDate(new Date())) : null)),
  );
  if (!steps) return null;
  const nextDisabled = steps.nextId === null && !steps.canOpenToday;
  const goNext = () => (steps.nextId === null ? void openDailyNote() : openExisting(steps.nextId));

  return (
    <>
      <button
        className="page-action page-action-icon"
        title="Previous note"
        aria-label="Previous note"
        disabled={steps.previousId === null}
        onClick={() => openExisting(steps.previousId)}
      >
        <HugeiconsIcon icon={ArrowLeft01Icon} size={16} strokeWidth={1.7} />
      </button>
      <button className="page-action page-action-icon" title="Next note" aria-label="Next note" disabled={nextDisabled} onClick={goNext}>
        <HugeiconsIcon icon={ArrowRight01Icon} size={16} strokeWidth={1.7} />
      </button>
    </>
  );
}
