import { useRef, useState } from "react";
import { positionOf, rangeBetween, spotNear, type CellSpot, type GridShape, type Position } from "./model/grid-cursor";

interface CursorState {
  active: CellSpot | null;
  corner: CellSpot | null;
  editing: boolean;
  draft: string | null;
}

const NOWHERE: CursorState = { active: null, corner: null, editing: false, draft: null };

const isSame = (left: CellSpot | null, right: CellSpot) => left?.rowId === right.rowId && left.ref === right.ref;

export function useCellCursor(shape: GridShape) {
  const [state, setState] = useState(NOWHERE);
  const lastPlace = useRef<Position>({ row: 0, column: 0 });

  const place = positionOf(shape, state.active);
  if (place) lastPlace.current = place;
  const active = place ? state.active : state.active && spotNear(shape, lastPlace.current);

  return {
    active,
    range: rangeBetween(shape, state.corner, active),
    editing: state.editing && place !== null,
    draft: state.draft,
    select: (spot: CellSpot | null, extend = false) => setState({ ...NOWHERE, active: spot, corner: extend ? (state.corner ?? active) : null }),
    selectBetween: (corner: CellSpot | null, spot: CellSpot | null) => setState({ ...NOWHERE, active: spot, corner }),
    edit: (spot: CellSpot, draft: string | null) => setState({ active: spot, corner: null, editing: true, draft }),
    stopEditing: (spot: CellSpot) => setState((now) => (now.editing && isSame(now.active, spot) ? { ...now, editing: false, draft: null } : now)),
  };
}

export type CellCursor = ReturnType<typeof useCellCursor>;
