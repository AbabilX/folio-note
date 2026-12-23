import { useLayoutEffect, type RefObject } from "react";
import { cellId } from "./cell-dom";
import type { CellSpot, GridShape } from "./model/grid-cursor";
import { scrollTopFor } from "./model/reveal";

interface RevealInput {
  gridRef: RefObject<HTMLElement | null>;
  gridId: string;
  active: CellSpot | null;
  shape: GridShape;
  isWindowed: boolean;
  rowHeight: number;
  covered: number;
}

export function useRevealCell({ gridRef, gridId, active, shape, isWindowed, rowHeight, covered }: RevealInput) {
  const rowId = active?.rowId;
  const ref = active?.ref;

  useLayoutEffect(() => {
    const grid = gridRef.current;
    if (!grid || rowId === undefined || ref === undefined) return;
    if (isWindowed) {
      const row = shape.rowIds.indexOf(rowId);
      const wanted = scrollTopFor({ row, rowHeight, scrollTop: grid.scrollTop, viewportHeight: grid.clientHeight, covered });
      if (wanted !== grid.scrollTop) grid.scrollTop = wanted;
    }
    document.getElementById(cellId(gridId, rowId, ref))?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [rowId, ref]);
}
