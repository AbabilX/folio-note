interface SpaceChoice {
  id: number;
}

export function chooseTargetSpace(savedId: number | null, activeId: number | null, spaces: SpaceChoice[]): number | null {
  const exists = (id: number | null) => id !== null && spaces.some((space) => space.id === id);
  if (exists(savedId)) return savedId;
  if (exists(activeId)) return activeId;
  return spaces[0]?.id ?? null;
}

export function needsDefaultSave(savedId: number | null, activeId: number | null): boolean {
  return savedId === null && activeId !== null;
}
