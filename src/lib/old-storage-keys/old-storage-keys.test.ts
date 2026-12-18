import { describe, expect, test } from "bun:test";
import { moveOldStorageKeys, type KeyValueStorage } from "./old-storage-keys";

function memoryStorage(start: Record<string, string>): KeyValueStorage & { data: Record<string, string> } {
  const data = { ...start };
  return {
    data,
    getItem: (key) => (key in data ? data[key] : null),
    setItem: (key, value) => {
      data[key] = value;
    },
  };
}

describe("old storage keys", () => {
  test("copies an old cairn key to its folio name and keeps the old one", () => {
    const storage = memoryStorage({ "cairn-settings": "{\"theme\":\"dark\"}" });
    moveOldStorageKeys(storage, ["settings"]);
    expect(storage.data["folio-settings"]).toBe("{\"theme\":\"dark\"}");
    expect(storage.data["cairn-settings"]).toBe("{\"theme\":\"dark\"}");
  });

  test("never overwrites a folio key that already exists", () => {
    const storage = memoryStorage({ "cairn-layout": "old", "folio-layout": "new" });
    moveOldStorageKeys(storage, ["layout"]);
    expect(storage.data["folio-layout"]).toBe("new");
  });

  test("does nothing when there is no old key", () => {
    const storage = memoryStorage({});
    moveOldStorageKeys(storage, ["panes"]);
    expect(storage.data).toEqual({});
  });
});
