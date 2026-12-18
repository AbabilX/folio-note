import { describe, expect, test } from "bun:test";
import { buildPrompt, threadTitle } from "./prompt";

describe("buildPrompt", () => {
  test("a plain message is sent as typed, the agent already has Cairn's prompt", () => {
    expect(buildPrompt("  Summarize my week ", [])).toBe("Summarize my week");
  });

  test("attached pages are listed by id so the agent can read them", () => {
    const prompt = buildPrompt("Fix typos", [{ id: 12, title: "Launch", kind: "page" }, { id: 4, title: "a.pdf", kind: "file" }]);
    expect(prompt).toContain("[page 12] Launch");
    expect(prompt).toContain("[file 4] a.pdf");
  });

  test("attached selections include the exact excerpt along with the page id", () => {
    const prompt = buildPrompt("Translate this", [
      { id: 7, title: "Inline styles", kind: "page", excerpt: "প্রথম লাইন\nsecond line" },
    ]);
    expect(prompt).toContain("[page 7] Inline styles (selected excerpt):");
    expect(prompt).toContain("প্রথম লাইন\nsecond line");
  });
});

describe("threadTitle", () => {
  test("first line, trimmed, short", () => {
    expect(threadTitle("  Hello there\nsecond line")).toBe("Hello there");
    expect(threadTitle("x".repeat(100)).length).toBe(60);
    expect(threadTitle("   ")).toBe("New thread");
  });
});
