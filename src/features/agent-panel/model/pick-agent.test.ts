import { describe, expect, test } from "bun:test";
import { pickAgent } from "./pick-agent";

const found = (names: string[]) =>
  ["claude", "gemini", "codex", "cursor-agent"].map((name) => ({ name, path: "", found: names.includes(name) }));

describe("pickAgent", () => {
  test("keeps the saved choice when it is installed and supported", () => {
    expect(pickAgent("gemini", found(["claude", "gemini"]))).toBe("gemini");
  });

  test("falls back to Claude Code, then Gemini", () => {
    expect(pickAgent("gemini", found(["claude"]))).toBe("claude");
    expect(pickAgent("claude", found(["gemini"]))).toBe("gemini");
  });

  test("nothing installed keeps the saved choice", () => {
    expect(pickAgent("gemini", found([]))).toBe("gemini");
  });
});
