import { useDatabaseIdsStore } from ".";

export function useIsDatabase(pageId: number): boolean {
  return useDatabaseIdsStore((state) => state.ids.has(pageId));
}
