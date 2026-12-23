import type { PageStatus } from "../../../../lib/types";
import { OptionChip, StatusChip } from "../../cells/option-chip";
import type { Column } from "../../model/field-ref";
import type { BoardColumnData } from "./model/board-columns";

export function GroupChip({ group, column }: { group: BoardColumnData; column: Column }) {
  if (!group.key) return <span className="db-text db-board-none">{group.label}</span>;
  if (column.kind === "status") return <StatusChip status={group.key as Exclude<PageStatus, "">} />;
  return <OptionChip name={group.label} color={group.color ?? "gray"} />;
}
