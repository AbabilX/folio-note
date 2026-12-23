import type { OptionColor, PageStatus } from "../../../lib/types";
import { statusLabel } from "../../editor/page-properties/status-options";
import { tagTint } from "../../editor/page-properties/tag-tint";
import "../../editor/text-color/text-colors.css";
import "./chips.css";

export function OptionChip({ name, color }: { name: string; color: OptionColor }) {
  return (
    <span className="db-chip" data-color={color} title={name}>
      {name}
    </span>
  );
}

export function TagChip({ tag }: { tag: string }) {
  return (
    <span className="db-chip db-chip-tag" style={tagTint(tag)} title={tag}>
      {tag}
    </span>
  );
}

export function StatusChip({ status }: { status: Exclude<PageStatus, ""> }) {
  return (
    <span className="db-chip db-chip-status">
      <span className={`prop-dot prop-dot-${status}`} />
      {statusLabel(status)}
    </span>
  );
}
