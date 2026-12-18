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

  test("includes active space and open page when provided", () => {
    const prompt = buildPrompt("Create a folder called Work", [], {
      spaceId: 2,
      spaceName: "Personal",
      openNode: { id: 9, kind: "page", title: "Daily log" },
    });
    expect(prompt).toContain("Active space: [space 2] Personal");
    expect(prompt).toContain("Open page: [page 9] Daily log");
    expect(prompt.endsWith("Create a folder called Work")).toBe(true);

    const noPage = buildPrompt("List items", [], { spaceId: 1, spaceName: "Home", openNode: null });
    expect(noPage).toContain("Active space: [space 1] Home");
    expect(noPage).not.toContain("Open ");
  });
});

describe("threadTitle", () => {
  test("first line, trimmed, short", () => {
    expect(threadTitle("  Hello there\nsecond line")).toBe("Hello there");
    expect(threadTitle("x".repeat(100)).length).toBe(60);
    expect(threadTitle("   ")).toBe("New thread");
  });
});
