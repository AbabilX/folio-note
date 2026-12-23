import { describe, expect, test } from "bun:test";
import { savePageBody } from "./save-page-body";

function storedPage(content: string) {
  const page = { content };
  const save = async (next: string, expected: string | null) => {
    if (expected !== null && expected !== page.content) return page.content;
    page.content = next;
    return null;
  };
  return { page, save };
}

describe("savePageBody", () => {
  test("saves when the page is still what the editor last saw", async () => {
    const { page, save } = storedPage("old");
    const synced = { current: "old" };
    expect(await savePageBody({ content: "mine", synced, closing: false, save })).toEqual({ kind: "saved" });
    expect(page.content).toBe("mine");
    expect(synced.current).toBe("mine");
  });

  test("never writes over text an agent added meanwhile", async () => {
    const { page, save } = storedPage("old + agent");
    const synced = { current: "old" };
    expect(await savePageBody({ content: "mine", synced, closing: false, save })).toEqual({ kind: "conflict", newer: "old + agent" });
    expect(page.content).toBe("old + agent");
    expect(synced.current).toBe("old");
  });

  test("a closing page keeps the user's typing and says it replaced newer text", async () => {
    const { page, save } = storedPage("old + agent");
    const synced = { current: "old" };
    expect(await savePageBody({ content: "mine", synced, closing: true, save })).toEqual({ kind: "replaced" });
    expect(page.content).toBe("mine");
    expect(synced.current).toBe("mine");
  });

  test("a failed save leaves the last seen text alone", async () => {
    const synced = { current: "old" };
    const save = async () => {
      throw new Error("disk full");
    };
    expect(savePageBody({ content: "mine", synced, closing: false, save })).rejects.toThrow("disk full");
    await Promise.resolve();
    expect(synced.current).toBe("old");
  });
});
