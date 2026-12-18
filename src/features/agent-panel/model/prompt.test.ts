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
});

describe("threadTitle", () => {
  test("first line, trimmed, short", () => {
    expect(threadTitle("  Hello there\nsecond line")).toBe("Hello there");
    expect(threadTitle("x".repeat(100)).length).toBe(60);
    expect(threadTitle("   ")).toBe("New thread");
  });
});
