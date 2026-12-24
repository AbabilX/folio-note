export function createPreviewCache<T>(read: (pageId: number) => Promise<T>, currentTick: () => number) {
  const entries = new Map<number, { tick: number; found: Promise<T> }>();
  return (pageId: number): Promise<T> => {
    const tick = currentTick();
    const entry = entries.get(pageId);
    if (entry?.tick === tick) return entry.found;
    const found = read(pageId);
    entries.set(pageId, { tick, found });
    found.catch(() => entries.delete(pageId));
    return found;
  };
}
