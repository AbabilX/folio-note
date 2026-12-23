import { describe, expect, test } from "bun:test";
import { saveLabel } from "./save-label";

describe("saveLabel", () => {
  test("idle shows nothing", () => expect(saveLabel("idle")).toBe(""));
  test("pending and saving show saving", () => {
    expect(saveLabel("pending")).toBe("Saving…");
    expect(saveLabel("saving")).toBe("Saving…");
  });
  test("saved", () => expect(saveLabel("saved")).toBe("Saved"));
  test("conflict", () => expect(saveLabel("conflict")).toBe("Not saved"));
  test("error", () => expect(saveLabel("error")).toBe("Not saved"));
});
