import { describe, expect, test } from "bun:test";
import type { AgentLink } from "./agent-link-types";
import { formatAgentNames, linkState, plannedChanges, readyToConnect } from "./planned-changes";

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

describe("formatAgentNames", () => {
  test("joins zero, one, two and three agent names cleanly", () => {
    const agy = { ...claude, id: "antigravity", name: "Antigravity" };
    const gemini = { ...claude, id: "gemini-cli", name: "Gemini CLI" };
    expect(formatAgentNames([])).toBe("");
    expect(formatAgentNames([claude])).toBe("Claude Code");
    expect(formatAgentNames([claude, agy])).toBe("Claude Code and Antigravity");
    expect(formatAgentNames([claude, agy, gemini])).toBe("Claude Code, Antigravity and Gemini CLI");
  });
});
