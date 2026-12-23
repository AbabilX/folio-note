import type { DatabaseRow } from "../../../lib/types";
import { formatDate } from "../../editor/page-properties/date-value";
import type { Column } from "../model/field-ref";
import { readValue } from "../model/read-value";
import { cellText } from "../model/cell-text";
import { CheckMark } from "./check-mark";
import { LinkText } from "./link-text";
import { OptionChip, StatusChip, TagChip } from "./option-chip";
import { RowTitle } from "./row-title";
import "./cell-content.css";

export function CellContent({ row, column }: { row: DatabaseRow; column: Column }) {
  if (column.kind === "title") return <RowTitle node={row.node} />;
  const value = readValue(row, column);
  switch (value.kind) {
    case "text":
      if (!value.text) return null;
      return column.kind === "url" ? <LinkText url={value.text} /> : <span className="db-text">{value.text}</span>;
    case "number":
      return <span className="db-text db-number">{cellText(row, column)}</span>;
    case "date":
      return value.date && <span className="db-text">{formatDate(value.date)}</span>;
    case "checkbox":
      return <CheckMark checked={value.checked} label={column.label} />;
    case "select":
      return value.option && <OptionChip {...value.option} />;
    case "status":
      return value.status && <StatusChip status={value.status} />;
    case "multi_select":
      return <span className="db-chips">{value.options.map((option) => <OptionChip key={option.id} {...option} />)}</span>;
    case "tags":
      return <span className="db-chips">{value.tags.map((tag) => <TagChip key={tag} tag={tag} />)}</span>;
  }
}
