interface Edges {
  left: number;
  right: number;
}

interface BlockRoom {
  blockLeft: number;
  page: Edges;
  columnBefore: Edges | null;
  marker: number;
}

export interface HandleLayout {
  showPlus: boolean;
  compact: boolean;
  width: number;
}

const WIDE: HandleLayout = { showPlus: true, compact: false, width: 52 };
const HANDLE_ONLY: HandleLayout = { showPlus: false, compact: false, width: 28 };
const COMPACT: HandleLayout = { showPlus: false, compact: true, width: 22 };

export function handleLayout(room: number): HandleLayout {
  if (room >= WIDE.width) return WIDE;
  return room >= HANDLE_ONLY.width ? HANDLE_ONLY : COMPACT;
}

export function roomBeside({ blockLeft, page, columnBefore, marker }: BlockRoom): number {
  const isSideBySide = columnBefore !== null && columnBefore.right <= blockLeft;
  return blockLeft - marker - (isSideBySide ? columnBefore.right : page.left);
}
