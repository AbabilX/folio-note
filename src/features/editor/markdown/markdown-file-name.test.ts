import { describe, expect, test } from "bun:test";
import { markdownFileName } from "./markdown-file-name";

describe("markdownFileName", () => {
  test("uses the title", () => expect(markdownFileName("My notes")).toBe("My notes.md"));
  test("empty title", () => expect(markdownFileName("  ")).toBe("Untitled.md"));
  test("strips characters files cannot hold", () =>
    expect(markdownFileName('a/b:c*?"<>|')).toBe("a-b-c-.md"));
  test("keeps bangla", () => expect(markdownFileName("আমার নোট")).toBe("আমার নোট.md"));
});
