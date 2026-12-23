import { describe, expect, test } from "bun:test";
import type { PageProperties, PropertiesChange } from "../../../lib/types";
import { EMPTY_PROPERTIES, applyChange } from "./properties-model";
import { createPropertiesSaver } from "./properties-saver";

function fakeStore() {
  let stored: PageProperties = EMPTY_PROPERTIES;
  const writes: { finish: () => void; fail: () => void }[] = [];
  const shown: PageProperties[] = [];
  const errors: unknown[] = [];
  const saver = createPropertiesSaver({
    read: async () => stored,
    write: (change: PropertiesChange) =>
      new Promise<PageProperties>((resolve, reject) => {
        writes.push({
          finish: () => resolve((stored = applyChange(stored, change))),
          fail: () => reject("Page is locked"),
        });
      }),
    onChange: (properties) => shown.push(properties),
    onError: (error) => errors.push(error),
  });
  const setStored = (next: PageProperties) => (stored = next);
  return { saver, writes, errors, setStored, latest: () => shown[shown.length - 1] };
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("createPropertiesSaver", () => {
  test("loads what is stored", async () => {
    const { saver, latest } = fakeStore();
    await saver.load();
    expect(latest()).toEqual(EMPTY_PROPERTIES);
  });

  test("shows a change at once and writes quick changes one after another", async () => {
    const { saver, writes, latest } = fakeStore();
    await saver.load();
    saver.save({ status: "todo" });
    saver.save({ date: "2026-01-02" });
    expect(latest()).toEqual({ ...EMPTY_PROPERTIES, status: "todo", date: "2026-01-02" });
    await settle();
    expect(writes).toHaveLength(1);
    writes[0].finish();
    await settle();
    expect(latest()?.date).toBe("2026-01-02");
    writes[1].finish();
    await settle();
    expect(latest()).toEqual({ ...EMPTY_PROPERTIES, status: "todo", date: "2026-01-02" });
  });

  test("a failed write puts the old value back and keeps the other changes", async () => {
    const { saver, writes, errors, latest } = fakeStore();
    await saver.load();
    saver.save({ status: "done" });
    saver.save({ url: "https://a.com/" });
    await settle();
    writes[0].fail();
    await settle();
    expect(latest()).toEqual({ ...EMPTY_PROPERTIES, url: "https://a.com/" });
    expect(errors).toEqual(["Page is locked"]);
  });

  test("a reload does not hide a change that is still being written", async () => {
    const { saver, writes, setStored, latest } = fakeStore();
    await saver.load();
    saver.save({ status: "done" });
    setStored({ ...EMPTY_PROPERTIES, tags: ["agent"] });
    await saver.load();
    expect(latest()?.status).toBe("done");
    await settle();
    writes[0].finish();
    await settle();
    expect(latest()).toEqual({ ...EMPTY_PROPERTIES, tags: ["agent"], status: "done" });
  });

  test("a failed read changes nothing", async () => {
    let calls = 0;
    const saver = createPropertiesSaver({
      read: () => Promise.reject("no"),
      write: async () => EMPTY_PROPERTIES,
      onChange: () => (calls += 1),
      onError: () => undefined,
    });
    await saver.load();
    expect(calls).toBe(0);
  });
});

describe("tag changes and another writer", () => {
  async function write(shown: string[], elsewhere: string[], next: string[]) {
    const { saver, writes, setStored, latest } = fakeStore();
    setStored({ ...EMPTY_PROPERTIES, tags: shown });
    await saver.load();
    setStored({ ...EMPTY_PROPERTIES, tags: elsewhere });
    saver.save({ tags: next });
    await settle();
    writes[0].finish();
    await settle();
    return latest()?.tags;
  }

  test("adding a tag keeps one added elsewhere", async () => {
    expect(await write(["a"], ["a", "agent"], ["a", "mine"])).toEqual(["a", "agent", "mine"]);
  });

  test("removing a tag keeps one added elsewhere", async () => {
    expect(await write(["a", "b"], ["a", "b", "agent"], ["b"])).toEqual(["b", "agent"]);
  });

  test("two quick changes both apply on top of the other writer", async () => {
    const { saver, writes, setStored, latest } = fakeStore();
    await saver.load();
    setStored({ ...EMPTY_PROPERTIES, tags: ["agent"] });
    saver.save({ tags: ["one"] });
    saver.save({ tags: ["one", "two"] });
    await settle();
    writes[0].finish();
    await settle();
    writes[1].finish();
    await settle();
    expect(latest()?.tags).toEqual(["agent", "one", "two"]);
  });
});
