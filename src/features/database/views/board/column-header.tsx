import { ArrowLeft01Icon, ArrowRight01Icon, ViewOffSlashIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { Column } from "../../model/field-ref";
import { GroupChip } from "./group-chip";
import type { BoardColumnData } from "./model/board-columns";

interface ColumnHeaderProps {
  group: BoardColumnData;
  column: Column;
  locked: boolean;
  onFold: () => void;
  onHide: () => void;
}

export function ColumnHeader({ group, column, locked, onFold, onHide }: ColumnHeaderProps) {
  const fold = `${group.folded ? "Unfold" : "Fold"} ${group.label}`;
  return (
    <div className="db-board-head">
      <GroupChip group={group} column={column} />
      <span className="db-board-count">{group.rows.length}</span>
      <span className="db-board-tools">
        {!locked && group.rows.length === 0 && (
          <button type="button" className="db-icon-button" aria-label={fold} title={fold} onClick={onFold}>
            <HugeiconsIcon icon={group.folded ? ArrowRight01Icon : ArrowLeft01Icon} size={14} strokeWidth={1.8} />
          </button>
        )}
        {!locked && (
          <button type="button" className="db-icon-button" aria-label={`Hide ${group.label}`} title={`Hide ${group.label}`} onClick={onHide}>
            <HugeiconsIcon icon={ViewOffSlashIcon} size={14} strokeWidth={1.8} />
          </button>
        )}
      </span>
    </div>
  );
}
