interface RevealInput {
  row: number;
  rowHeight: number;
  scrollTop: number;
  viewportHeight: number;
  covered: number;
}

export function scrollTopFor({ row, rowHeight, scrollTop, viewportHeight, covered }: RevealInput): number {
  const top = row * rowHeight;
  const lowest = top + rowHeight - (viewportHeight - covered);
  return Math.max(lowest, Math.min(scrollTop, top));
}
