const EDGE = 48;
const FASTEST = 18;

export function slotFromMiddles(middles: number[], pointer: number): number {
  const slot = middles.findIndex((middle) => pointer < middle);
  return slot < 0 ? middles.length : slot;
}

export function edgeStep(pointer: number, start: number, end: number): number {
  const fromStart = pointer - start;
  const fromEnd = end - pointer;
  if (fromStart < EDGE) return -Math.ceil((FASTEST * (EDGE - Math.max(0, fromStart))) / EDGE);
  if (fromEnd < EDGE) return Math.ceil((FASTEST * (EDGE - Math.max(0, fromEnd))) / EDGE);
  return 0;
}
