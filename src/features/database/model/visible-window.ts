export interface WindowInput {
  scrollTop: number;
  viewportHeight: number;
  rowHeight: number;
  rowCount: number;
  overscan: number;
}

export function visibleWindow({ scrollTop, viewportHeight, rowHeight, rowCount, overscan }: WindowInput): { first: number; last: number } {
  if (rowCount <= 0) return { first: 0, last: -1 };
  if (rowHeight <= 0) return { first: 0, last: rowCount - 1 };
  const scroll = Math.min(Math.max(0, scrollTop), Math.max(0, rowCount * rowHeight - viewportHeight));
  const top = Math.floor(scroll / rowHeight);
  const bottom = Math.ceil((scroll + viewportHeight) / rowHeight) - 1;
  return { first: Math.max(0, top - overscan), last: Math.min(rowCount - 1, bottom + overscan) };
}
