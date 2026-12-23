export function slotAt(index: number, pointer: number, start: number, size: number): number {
  return pointer < start + size / 2 ? index : index + 1;
}

export function indexAfterDrop(from: number, slot: number): number {
  return slot > from ? slot - 1 : slot;
}
