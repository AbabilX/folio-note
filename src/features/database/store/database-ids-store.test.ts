import { describe, expect, test } from "bun:test";
import { createDatabaseIdsStore } from "./database-ids-store";

describe("createDatabaseIdsStore", () => {
  test("loads ids and keeps the same set when nothing changed", async () => {
    const store = createDatabaseIdsStore(async () => [1, 2]);
    await store.getState().load();
    const first = store.getState().ids;
    expect([...first]).toEqual([1, 2]);
    await store.getState().load();
    expect(store.getState().ids).toBe(first);
  });

  test("a late or failed reply changes nothing", async () => {
    const replies: { resolve: (ids: number[]) => void; reject: () => void }[] = [];
    const store = createDatabaseIdsStore(() => new Promise((resolve, reject) => replies.push({ resolve, reject })));
    const older = store.getState().load();
    const newer = store.getState().load();
    replies[1].resolve([2]);
    replies[0].resolve([1]);
    await Promise.all([older, newer]);
    const failing = store.getState().load();
    replies[2].reject();
    await failing;
    expect([...store.getState().ids]).toEqual([2]);
  });

  test("says when the ids are known, also when there are none", async () => {
    const store = createDatabaseIdsStore(async () => []);
    expect(store.getState().isLoaded).toBe(false);
    await store.getState().load();
    expect(store.getState().isLoaded).toBe(true);
  });
});
