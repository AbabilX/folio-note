import { describe, expect, test } from "bun:test";
import type { AgentLink } from "./agent-link-types";
import { formatAgentNames, linkState, needsRestart, plannedChanges, readyToConnect } from "./planned-changes";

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
  config_file: null,
};

const desktop: AgentLink = {
  ...claude,
  id: "claude-desktop",
  name: "Claude Desktop",
  program: "",
  command: "",
  rules_file: null,
  config_file: "/Users/me/Library/Application Support/Claude/claude_desktop_config.json",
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

describe("plannedChanges for an agent with a settings file", () => {
  test("names the file, says other settings stay and asks for a restart", () => {
    const changes = plannedChanges(desktop);
    expect(changes).toHaveLength(3);
    expect(changes[0]).toContain('"folio"');
    expect(changes[0]).toContain(desktop.config_file!);
    expect(changes[0]).toContain(desktop.mcp_path);
    expect(changes[1]).toContain("Everything else in that file stays");
    expect(changes[2]).toContain("Restart Claude Desktop");
    expect(changes.join(" ")).not.toContain("Runs:");
  });
});

describe("needsRestart", () => {
  test("is true only when a connected id belongs to an agent with a settings file", () => {
    expect(needsRestart([claude, desktop], ["claude"])).toBe(false);
    expect(needsRestart([claude, desktop], ["claude", "claude-desktop"])).toBe(true);
    expect(needsRestart([claude, desktop], [])).toBe(false);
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
