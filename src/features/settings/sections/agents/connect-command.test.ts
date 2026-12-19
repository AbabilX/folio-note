import { describe, expect, test } from "bun:test";
import { AGENTS, connectInstructions } from "./connect-command";

const path = "/Applications/Folio Note.app/Contents/MacOS/folio-mcp";

describe("connectInstructions", () => {
  test("claude code is one command", () => {
    expect(connectInstructions("claude", path).text).toBe(`claude mcp add folio -- "${path}"`);
  });

  test("codex is one command", () => {
    expect(connectInstructions("codex", path).text).toBe(`codex mcp add folio -- "${path}"`);
  });

  test("gemini, cursor and others get a JSON snippet that parses", () => {
    for (const agent of ["gemini", "cursor", "other"] as const) {
      const parsed = JSON.parse(connectInstructions(agent, path).text);
      expect(parsed.mcpServers.folio.command).toBe(path);
    }
  });

  test("says where the snippet goes", () => {
    expect(connectInstructions("gemini", path).where).toContain("~/.gemini/settings.json");
    expect(connectInstructions("cursor", path).where).toContain("mcp.json");
  });

  test("a path with quotes stays one argument", () => {
    expect(connectInstructions("claude", '/a "b"/folio-mcp').text).toBe('claude mcp add folio -- "/a \\"b\\"/folio-mcp"');
  });

  test("shell characters in the path are not expanded", () => {
    expect(connectInstructions("codex", "/a/$HOME/`x`").text).toBe('codex mcp add folio -- "/a/\\$HOME/\\`x\\`"');
  });

  test("every agent has a card", () => {
    expect(AGENTS.map((agent) => agent.id)).toEqual(["claude", "gemini", "codex", "cursor", "other"]);
  });

  test("windows paths show PowerShell and keep single backslashes", () => {
    const winPath = "C:\\Program Files\\Folio Note\\folio-mcp.exe";
    const info = connectInstructions("claude", winPath);
    expect(info.where).toContain("PowerShell");
    expect(info.text).toBe(`claude mcp add folio -- "${winPath}"`);
  });
});
