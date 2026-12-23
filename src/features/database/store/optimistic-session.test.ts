import { describe, expect, test } from "bun:test";
import { createOptimisticSession } from "./optimistic-session";

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

function setup() {
  const reads: ((value: string[]) => void)[] = [];
  const shown: string[][] = [];
  const errors: unknown[] = [];
  const session = createOptimisticSession<string[]>({
    read: () => new Promise((resolve) => reads.push(resolve)),
    onChange: (value) => shown.push(value),
    onError: (error) => errors.push(error),
    onLoadError: (error) => errors.push(error),
  });
  return { session, reads, errors, latest: () => shown[shown.length - 1] };
}

const add = (item: string) => (list: string[]) => (list.includes(item) ? list : [...list, item]);

describe("createOptimisticSession", () => {
  test("an older read never replaces a newer one", async () => {
    const { session, reads, latest } = setup();
    void session.load();
    void session.load();
    reads[1](["new"]);
    await settle();
    reads[0](["old"]);
    await settle();
    expect(latest()).toEqual(["new"]);
  });

  test("a read that started before a write finished is read again", async () => {
    const { session, reads, latest } = setup();
    void session.load();
    reads[0]([]);
    await settle();
    void session.load();
    await session.run({ patch: add("mine"), write: async () => undefined });
    reads[1]([]);
    await settle();
    expect(latest()).toEqual(["mine"]);
    reads[2](["mine", "theirs"]);
    await settle();
    expect(latest()).toEqual(["mine", "theirs"]);
  });

  test("pending and held changes stay on top of a read", async () => {
    const { session, reads, latest } = setup();
    void session.load();
    reads[0]([]);
    await settle();
    session.hold("draft", add("draft"));
    void session.run({ patch: add("pending"), write: () => new Promise(() => undefined) });
    void session.load();
    reads[1](["theirs"]);
    await settle();
    expect(latest()).toEqual(["theirs", "pending", "draft"]);
    session.hold("draft", null);
    expect(latest()).toEqual(["theirs", "pending"]);
  });

  test("a failed write rolls back, reports and reads again", async () => {
    const { session, reads, errors, latest } = setup();
    void session.load();
    reads[0]([]);
    await settle();
    const done = session.run({ patch: add("bad"), write: () => Promise.reject("locked") });
    expect(latest()).toEqual(["bad"]);
    await settle();
    reads[1]([]);
    expect(await done).toBeNull();
    expect(latest()).toEqual([]);
    expect(errors).toEqual(["locked"]);
  });
});
