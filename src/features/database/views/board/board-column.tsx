import type { CSSProperties, KeyboardEvent } from "react";
import type { DatabaseRow } from "../../../../lib/types";
import type { DatabaseViewProps } from "../view-props";
import type { Column } from "../../model/field-ref";
import { addAndOpen } from "../shared/add-and-open";
import { MoreButton } from "../shared/more-button";
import { NewButton } from "../shared/new-button";
import { PageCard } from "../shared/page-card";
import type { useRowMenu } from "../shared/use-row-menu";
import { usePagedRows } from "../shared/use-paged-rows";
import { ColumnHeader } from "./column-header";
import type { BoardColumnData } from "./model/board-columns";
import type { CardFocus } from "./model/board-keys";
import type { BoardDragging } from "./use-board-drag";

interface BoardColumnProps extends DatabaseViewProps {
  group: BoardColumnData;
  groupColumn: Column;
  dragging: BoardDragging;
  openMenu: ReturnType<typeof useRowMenu>["openMenu"];
  onCardKey: (event: KeyboardEvent, spot: CardFocus, node: DatabaseRow["node"]) => void;
  onFold: () => void;
  onHide: () => void;
}

export function BoardColumn(props: BoardColumnProps) {
  const { group, groupColumn, dragging, columns, config, locked, createdRowId, openMenu, onCardKey, onFold, onHide } = props;
  const { shown, hiddenCount, showMore } = usePagedRows(group.rows, 50, createdRowId);
  const { drag } = dragging;
  const isTarget = drag?.toKey === group.key;
  const showLine = isTarget && config.sorts.length === 0 && !locked;
  const tint = group.color ? ({ "--picked": `var(--swatch-${group.color})` } as CSSProperties) : undefined;

  return (
    <section
      className={`db-board-column${group.folded ? " db-board-folded" : ""}${isTarget ? " db-board-target" : ""}`}
      style={tint}
      aria-label={`${group.label}, ${group.rows.length}`}
      onDragOver={(event) => dragging.over(event, group.key)}
      onDrop={(event) => dragging.drop(event, group.key)}
    >
      <ColumnHeader group={group} column={groupColumn} locked={locked} onFold={onFold} onHide={onHide} />
      {!group.folded && (
        <div className="db-board-cards">
          {shown.map((row, index) => (
            <PageCard
              key={row.node.id}
              row={row}
              columns={columns}
              config={config}
              onMenu={openMenu}
              data-card={`${group.key}:${row.node.id}`}
              data-drop={showLine && drag.slot === index ? "before" : undefined}
              data-dragged={drag?.rowId === row.node.id || undefined}
              draggable={!row.node.locked}
              onDragStart={(event) => dragging.start(event, row.node.id, group.key)}
              onDragEnd={dragging.end}
              onKeyDown={(event) => onCardKey(event, { key: group.key, index }, row.node)}
            />
          ))}
          {showLine && drag.slot >= shown.length && <div className="db-board-end" />}
          <MoreButton count={hiddenCount} onMore={showMore} />
          <NewButton onClick={() => void addAndOpen(props, { ref: groupColumn.ref, key: group.key })} />
        </div>
      )}
    </section>
  );
}
