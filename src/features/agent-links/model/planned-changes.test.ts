import { describe, expect, test } from "bun:test";
import type { AgentLink } from "./agent-link-types";
import { linkState, plannedChanges, readyToConnect } from "./planned-changes";

const claude: AgentLink = {
  id: "claude",
  name: "Claude Code",
  program: "claude",
  installed: true,
  connected: false,
  server_name: "folio",
  mcp_path: "/Applications/Folio Note.app/Contents/MacOS/folio-mcp",
  command: "claude mcp add --scope user folio -- '/Applications/Folio Note.app/Contents/MacOS/folio-mcp'",
  rules_file: "/Users/me/.claude/CLAUDE.md",
};

describe("plannedChanges", () => {
  test("names the server, the path, the command and the rules file", () => {
    const changes = plannedChanges(claude);
    expect(changes[0]).toContain('"folio"');
    expect(changes[0]).toContain("Claude Code");
    expect(changes[0]).toContain(claude.mcp_path);
    expect(changes[1]).toContain(claude.command);
    expect(changes[2]).toContain("/Users/me/.claude/CLAUDE.md");
    expect(changes[2]).toContain("folio-note:start");
  });

  test("an agent without a rules file gets no block line", () => {
    expect(plannedChanges({ ...claude, rules_file: null })).toHaveLength(2);
  });
});

describe("linkState", () => {
  test("reads not installed, not connected and connected", () => {
    expect(linkState({ ...claude, installed: false })).toBe("Not installed");
    expect(linkState(claude)).toBe("Not connected");
    expect(linkState({ ...claude, connected: true })).toBe("Connected");
  });
});

describe("readyToConnect", () => {
  test("keeps installed agents that are not connected yet", () => {
    const links = [claude, { ...claude, id: "a", installed: false }, { ...claude, id: "b", connected: true }];
    expect(readyToConnect(links).map((link) => link.id)).toEqual(["claude"]);
  });
});
