import { describe, expect, test } from "bun:test";
import { buildPrompt, threadTitle } from "./prompt";

describe("buildPrompt", () => {
  test("a plain message is sent as typed, the agent already has Folio Note's prompt", () => {
    expect(buildPrompt("  Summarize my week ", [])).toBe("Summarize my week");
  });

  test("attached pages are listed by id so the agent can read them", () => {
    const prompt = buildPrompt("Fix typos", [
      { id: 12, title: "Launch", kind: "page" },
      { id: 4, title: "a.pdf", kind: "file" },
      { id: 8, title: "Notes", kind: "folder" },
    ]);
    expect(prompt).toContain("Launch (page id 12)");
    expect(prompt).toContain("a.pdf (file id 4)");
    expect(prompt).toContain("Notes (folder id 8)");
  });

  test("attached selections include the exact excerpt along with the page id", () => {
    const prompt = buildPrompt("Translate this", [
      { id: 7, title: "Inline styles", kind: "page", excerpt: "প্রথম লাইন\nsecond line" },
    ]);
    expect(prompt).toContain("Inline styles (page id 7), selected excerpt:");
    expect(prompt).toContain("প্রথম লাইন\nsecond line");
  });

  test("tells the agent the user's name when there is one", () => {
    const prompt = buildPrompt("Hi", [], { spaceId: 1, spaceName: "Home", userName: "মুরাদ" });
    expect(prompt).toContain("The user's name is মুরাদ.");
    expect(buildPrompt("Hi", [], { spaceId: 1, spaceName: "Home" })).not.toContain("user's name");
  });

  test("tells the agent what day it is, so tomorrow means tomorrow", () => {
    const prompt = buildPrompt("Remind me tomorrow", [], { spaceId: 1, spaceName: "Home", now: new Date(2026, 11, 27, 0, 5) });
    expect(prompt).toContain("- Today is Sunday, 2026-12-27.");
    expect(buildPrompt("Hi", [], { spaceId: 1, spaceName: "Home" })).not.toContain("Today is");
  });

  test("includes active space and open page when provided", () => {
    const prompt = buildPrompt("Create a folder called Work", [], {
      spaceId: 2,
      spaceName: "Personal",
      openNode: { id: 9, kind: "page", title: "Daily log" },
    });
    expect(prompt).toContain("Active space: [space 2] Personal");
    expect(prompt).toContain("Open page: Daily log (page id 9)");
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
