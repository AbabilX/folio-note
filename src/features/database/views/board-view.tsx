import { useRef } from "react";
import { findColumn } from "../model/field-ref";
import { boardGroupRef, groupRows } from "../model/group-rows";
import { BoardBar } from "./board/board-bar";
import { BoardColumn } from "./board/board-column";
import { boardColumns, toggleKey } from "./board/model/board-columns";
import { useBoardDrag } from "./board/use-board-drag";
import { useBoardKeys } from "./board/use-board-keys";
import { useBoardMoves } from "./board/use-board-moves";
import { useRowMenu } from "./shared/use-row-menu";
import { useShowCreated } from "./shared/use-show-created";
import type { DatabaseViewProps } from "./view-props";
import "./board/board.css";

export function BoardView(props: DatabaseViewProps) {
  const { databaseId, config, columns, rows, locked, inline, createdRowId, onCreatedShown, onConfig } = props;
  const boardRef = useRef<HTMLDivElement>(null);
  const groupRef = boardGroupRef(columns, config.group);
  const groupColumn = findColumn(columns, groupRef) ?? columns[0];
  const groups = groupRows(rows, columns, groupRef);
  const { shown, hidden } = boardColumns(groups, groupRef, config);
  const move = useBoardMoves({ databaseId, column: groupColumn, groups, sorted: config.sorts.length > 0, locked });
  const dragging = useBoardDrag(move);
  const onCardKey = useBoardKeys({ boardRef, columns: shown, move });
  const { openMenu, rowMenu } = useRowMenu(databaseId, rows);
  useShowCreated(boardRef, createdRowId, onCreatedShown);

  return (
    <>
      <BoardBar
        columns={columns}
        groupRef={groupRef}
        hidden={hidden}
        sorted={config.sorts.length > 0}
        locked={locked}
        onGroup={(group) => onConfig({ ...config, group })}
        onShow={(id) => onConfig({ ...config, hiddenGroups: toggleKey(config.hiddenGroups, id) })}
      />
      <div ref={boardRef} className={`db-board${inline ? " db-board-inline" : ""}`} onDragOver={dragging.scroll}>
        {shown.map((group) => (
          <BoardColumn
            key={group.id}
            {...props}
            group={group}
            groupColumn={groupColumn}
            dragging={dragging}
            openMenu={openMenu}
            onCardKey={onCardKey}
            onFold={() => onConfig({ ...config, foldedGroups: toggleKey(config.foldedGroups, group.id) })}
            onHide={() => onConfig({ ...config, hiddenGroups: toggleKey(config.hiddenGroups, group.id) })}
          />
        ))}
      </div>
      {rowMenu}
    </>
  );
}
