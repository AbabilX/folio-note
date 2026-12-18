import { useMemo, useRef, type KeyboardEvent, type PointerEvent } from "react";
import { GRID_COLUMNS, GRID_ROWS, cellColor, clampCell, nearestCell, type GridCell } from "../model/dot-grid";
import { appendColor, setColor } from "../model/edit-theme";
import { MAX_COLORS, type SpaceTheme } from "../model/space-theme";
import "./dot-grid.css";

const ARROW_STEPS: Record<string, GridCell> = {
  ArrowLeft: { column: -1, row: 0 },
  ArrowRight: { column: 1, row: 0 },
  ArrowUp: { column: 0, row: -1 },
  ArrowDown: { column: 0, row: 1 },
};

const ALL_CELLS: GridCell[] = Array.from({ length: GRID_ROWS * GRID_COLUMNS }, (_, index) => ({
  column: index % GRID_COLUMNS,
  row: Math.floor(index / GRID_COLUMNS),
}));

function cellCenter({ column, row }: GridCell) {
  return { left: `${((column + 0.5) / GRID_COLUMNS) * 100}%`, top: `${((row + 0.5) / GRID_ROWS) * 100}%` };
}

interface DotGridProps {
  theme: SpaceTheme;
  shownColors: string[];
  selected: number;
  onSelect: (index: number) => void;
  onChange: (theme: SpaceTheme) => void;
}

export function DotGrid({ theme, shownColors, selected, onSelect, onChange }: DotGridProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef<number | null>(null);
  const handles = useMemo(() => theme.colors.map((color) => nearestCell(color)), [theme.colors]);
  const canAdd = theme.colors.length < MAX_COLORS;

  function cellAt(event: PointerEvent) {
    const box = panelRef.current!.getBoundingClientRect();
    return clampCell({
      column: Math.floor(((event.clientX - box.left) / box.width) * GRID_COLUMNS),
      row: Math.floor(((event.clientY - box.top) / box.height) * GRID_ROWS),
    });
  }

  function startDrag(event: PointerEvent, index: number) {
    draggingRef.current = index;
    onSelect(index);
    panelRef.current!.setPointerCapture(event.pointerId);
  }

  function onPanelDown(event: PointerEvent) {
    const color = cellColor(cellAt(event));
    if (canAdd) {
      onChange(appendColor(theme, color));
      startDrag(event, theme.colors.length);
      return;
    }
    onChange(setColor(theme, selected, color));
    startDrag(event, selected);
  }

  function onPointerMove(event: PointerEvent) {
    const index = draggingRef.current;
    if (index !== null) onChange(setColor(theme, index, cellColor(cellAt(event))));
  }

  function onHandleKey(event: KeyboardEvent, index: number) {
    const step = ARROW_STEPS[event.key];
    if (!step) return;
    event.preventDefault();
    const handle = handles[index];
    onChange(setColor(theme, index, cellColor(clampCell({ column: handle.column + step.column, row: handle.row + step.row }))));
  }

  return (
    <div
      ref={panelRef}
      className="dg"
      onPointerDown={onPanelDown}
      onPointerMove={onPointerMove}
      onPointerUp={() => (draggingRef.current = null)}
    >
      {ALL_CELLS.map((cell) => (
        <span key={`${cell.column}-${cell.row}`} className="dg-dot" style={{ background: cellColor(cell) }} />
      ))}
      {handles.map((handle, index) => (
        <span
          key={index}
          className={`dg-handle${index === selected ? " dg-handle-on" : ""}`}
          role="slider"
          tabIndex={0}
          aria-label={`Color ${index + 1}`}
          aria-valuetext={theme.colors[index]}
          aria-valuenow={handle.column}
          style={{ ...cellCenter(handle), background: shownColors[index] }}
          onFocus={() => onSelect(index)}
          onKeyDown={(event) => onHandleKey(event, index)}
          onPointerDown={(event) => {
            event.stopPropagation();
            startDrag(event, index);
          }}
        />
      ))}
    </div>
  );
}
