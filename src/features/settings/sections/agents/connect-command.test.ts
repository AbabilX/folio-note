import { describe, expect, test } from "bun:test";
import { AGENTS, connectInstructions } from "./connect-command";

const path = "/Applications/Folio Note.app/Contents/MacOS/cairn-mcp";

describe("connectInstructions", () => {
  test("claude code is one command", () => {
    expect(connectInstructions("claude", path).text).toBe(`claude mcp add cairn -- "${path}"`);
  });

  test("codex is one command", () => {
    expect(connectInstructions("codex", path).text).toBe(`codex mcp add cairn -- "${path}"`);
  });

  test("gemini, cursor and others get a JSON snippet that parses", () => {
    for (const agent of ["gemini", "cursor", "other"] as const) {
      const parsed = JSON.parse(connectInstructions(agent, path).text);
      expect(parsed.mcpServers.cairn.command).toBe(path);
    }
  });

  test("says where the snippet goes", () => {
    expect(connectInstructions("gemini", path).where).toContain("~/.gemini/settings.json");
    expect(connectInstructions("cursor", path).where).toContain("mcp.json");
  });

  test("a path with quotes stays one argument", () => {
    expect(connectInstructions("claude", '/a "b"/cairn-mcp').text).toBe('claude mcp add cairn -- "/a \\"b\\"/cairn-mcp"');
  });

  test("shell characters in the path are not expanded", () => {
    expect(connectInstructions("codex", "/a/$HOME/`x`").text).toBe('codex mcp add cairn -- "/a/\\$HOME/\\`x\\`"');
  });

  test("every agent has a card", () => {
    expect(AGENTS.map((agent) => agent.id)).toEqual(["claude", "gemini", "codex", "cursor", "other"]);
  });
});
