import { create } from "zustand";

interface DatabaseIdsState {
  ids: ReadonlySet<number>;
  load: () => Promise<void>;
}

export function createDatabaseIdsStore(list: () => Promise<number[]>) {
  let latest = 0;
  return create<DatabaseIdsState>((set, get) => ({
    ids: new Set(),
    load: async () => {
      const request = ++latest;
      try {
        const found = await list();
        const { ids } = get();
        const isSame = found.length === ids.size && found.every((id) => ids.has(id));
        if (request === latest && !isSame) set({ ids: new Set(found) });
      } catch {
        return;
      }
    },
  }));
}
