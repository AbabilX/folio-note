import { Add01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useEffect, useId, useMemo, useRef, type CSSProperties } from "react";
import { CellEditor } from "../cells/editors";
import { findColumn } from "../model/field-ref";
import { RowMenu } from "../rows/row-menu";
import { useDatabaseStore } from "../store";
import type { DatabaseViewProps } from "../views/view-props";
import { cellId } from "./cell-dom";
import { columnWidth, gridTemplate, tableColumns, tableWidth } from "./model/table-columns";
import { TableFooter } from "./table-footer";
import { TableHeader } from "./table-header";
import { TableRow } from "./table-row";
import { useRevealCell } from "./use-reveal-cell";
import { useRowWindow } from "./use-row-window";
import { useTableGrid } from "./use-table-grid";
import "./table.css";
import "./table-cells.css";
import "./table-parts.css";

const ROW_HEIGHT = 36;
const WRAPPED_ROW_HEIGHT = 80;
const HEAD_AND_FOOT = 72;

export function TableView({ databaseId, view, config, columns, rows, today, locked, inline, createdRowId, onCreatedShown, onConfig, onNewRow, onFilterBy }: DatabaseViewProps) {
  const gridRef = useRef<HTMLDivElement>(null);
  const gridId = useId();
  const shown = useMemo(() => tableColumns(columns, config), [columns, config]);
  const grid = useTableGrid({ databaseId, gridRef, rows, columns: shown, today });
  const { cursor, rowMenu } = grid;
  const { active, range, editing, draft } = cursor;
  const rowHeight = config.wrap ? WRAPPED_ROW_HEIGHT : ROW_HEIGHT;
  const { first, last, before, after, isWindowed } = useRowWindow(gridRef, rows.length, rowHeight);
  useRevealCell({ gridRef, gridId, active, shape: grid.shape, isWindowed, rowHeight, covered: HEAD_AND_FOOT });

  useEffect(() => {
    if (createdRowId === null || !rows.some((row) => row.node.id === createdRowId)) return;
    cursor.edit({ rowId: createdRowId, ref: "title" }, null);
    onCreatedShown();
  }, [createdRowId, rows]);

  const drawn = rows.slice(first, last + 1);
  const editedColumn = editing && active ? findColumn(columns, active.ref) : undefined;
  const editedRow = editedColumn && drawn.find((row) => row.node.id === active?.rowId);
  const menuRow = rowMenu && rows.find((row) => row.node.id === rowMenu.rowId);
  const isActiveDrawn = active !== null && drawn.some((row) => row.node.id === active.rowId);
  const store = useDatabaseStore.getState();

  const editor = editedRow && editedColumn && active && (
    <CellEditor
      key={`${active.rowId}:${active.ref}`}
      row={editedRow}
      column={editedColumn}
      draft={draft}
      today={today}
      onSave={(value) => store.setCell(databaseId, active.rowId, active.ref, value)}
      onDone={(next) => grid.finishEditing(active, next)}
      onSaveOptions={
        locked || editedColumn.fieldId === null
          ? undefined
          : (options) => void store.updateField(databaseId, editedColumn.fieldId ?? 0, editedColumn.label, options)
      }
    />
  );

  const sizes = {
    "--db-columns": gridTemplate(shown, config.widths),
    "--db-width": `${tableWidth(shown, config.widths)}px`,
    "--db-first-width": `${columnWidth(shown[0], config.widths)}px`,
    "--db-row-height": `${rowHeight}px`,
  } as CSSProperties;
  const classes = ["db-table", inline && "db-table-inline", config.wrap && "db-table-wrap", isWindowed && "db-table-windowed"];

  return (
    <>
      <div
        ref={gridRef}
        className={classes.filter(Boolean).join(" ")}
        style={sizes}
        role="grid"
        tabIndex={0}
        aria-label={view.name}
        aria-multiselectable
        aria-rowcount={rows.length + 1}
        aria-colcount={shown.length}
        aria-activedescendant={isActiveDrawn ? cellId(gridId, active.rowId, active.ref) : undefined}
        {...grid.gridProps}
      >
        <TableHeader databaseId={databaseId} config={config} columns={columns} shown={shown} locked={locked} gridRef={gridRef} onConfig={onConfig} onFilterBy={onFilterBy} onDown={grid.enterFromHeader} />
        <div role="rowgroup" style={{ paddingTop: before, paddingBottom: after }}>
          {drawn.map((row, place) => {
            const index = first + place;
            const isInRange = range !== null && index >= range.top && index <= range.bottom;
            const isActive = active?.rowId === row.node.id;
            return (
              <TableRow
                key={row.node.id}
                row={row}
                index={index}
                columns={shown}
                gridId={gridId}
                activeRef={isActive ? active.ref : null}
                selectedFrom={isInRange ? range.left : -1}
                selectedTo={isInRange ? range.right : -1}
                menuOpen={rowMenu?.rowId === row.node.id}
                editor={isActive && editor ? editor : null}
              />
            );
          })}
        </div>
        <div className="db-new" role="row">
          <div role="gridcell">
            <button type="button" className="db-new-row" onClick={() => void onNewRow()}>
              <HugeiconsIcon icon={Add01Icon} size={15} strokeWidth={1.7} />
              New
            </button>
          </div>
        </div>
        <TableFooter columns={shown} rows={rows} calculations={config.calculations} locked={locked} onCalculations={(calculations) => onConfig({ ...config, calculations })} />
      </div>
      {rowMenu && menuRow && <RowMenu key={rowMenu.rowId} databaseId={databaseId} row={menuRow} at={rowMenu.at} onClose={grid.closeRowMenu} />}
    </>
  );
}
