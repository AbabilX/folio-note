import { describe, expect, test } from "bun:test";
import { sessionInfo } from "./fixtures";
import { allowedToolLabels } from "./always-allowed";

describe("allowedToolLabels", () => {
  test("names the tools the user chose to always allow in this chat", () => {
    const session = sessionInfo({ always_allowed: ["mcp__folio__insert_lines", "mcp__folio__create_folder", "Bash"] });
    expect(allowedToolLabels(session)).toEqual(["insert lines", "create folder", "Bash"]);
  });

  test("is empty without a session or without the field", () => {
    expect(allowedToolLabels(null)).toEqual([]);
    expect(allowedToolLabels(sessionInfo({}))).toEqual([]);
  });
});
