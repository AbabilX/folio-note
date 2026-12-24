import { create } from "zustand";

interface DatabaseIdsState {
  ids: ReadonlySet<number>;
  isLoaded: boolean;
  load: () => Promise<void>;
}

export function createDatabaseIdsStore(list: () => Promise<number[]>) {
  let latest = 0;
  return create<DatabaseIdsState>((set, get) => ({
    ids: new Set(),
    isLoaded: false,
    load: async () => {
      const request = ++latest;
      try {
        const found = await list();
        const { ids, isLoaded } = get();
        const isSame = isLoaded && found.length === ids.size && found.every((id) => ids.has(id));
        if (request === latest && !isSame) set({ ids: new Set(found), isLoaded: true });
      } catch {
        return;
      }
    },
  }));
}
