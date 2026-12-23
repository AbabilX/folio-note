import type { HTMLAttributes, KeyboardEvent, MouseEvent, ReactNode } from "react";
import type { DatabaseRow } from "../../../../lib/types";
import { RowTitle } from "../../cells/row-title";
import type { Column } from "../../model/field-ref";
import type { ViewConfig } from "../../model/view-config";
import { openPage } from "./open-page";
import { PropertyChips } from "./property-chips";
import "./shared.css";

interface PageCardProps extends HTMLAttributes<HTMLDivElement> {
  row: DatabaseRow;
  columns: Column[];
  config: ViewConfig;
  cover?: ReactNode;
  onMenu: (event: MouseEvent, rowId: number) => void;
}

export function PageCard({ row, columns, config, cover, onMenu, className = "", onKeyDown, ...rest }: PageCardProps) {
  function handleKeys(event: KeyboardEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget) return;
    if (event.key !== "Enter" && event.key !== " ") return onKeyDown?.(event);
    event.preventDefault();
    openPage(row, event);
  }

  return (
    <div
      {...rest}
      className={`db-card ${className}`.trim()}
      data-row-id={row.node.id}
      role="button"
      tabIndex={0}
      onKeyDown={handleKeys}
      onClick={(event) => openPage(row, event)}
      onContextMenu={(event) => onMenu(event, row.node.id)}
    >
      {cover}
      <span className="db-card-body">
        <span className="db-card-title">
          <RowTitle node={row.node} />
        </span>
        <PropertyChips row={row} columns={columns} config={config} />
      </span>
    </div>
  );
}
