import { describe, expect, test } from "bun:test";
import { sessionInfo } from "./fixtures";
import {
  FOLIO_COMPACT,
  commandOf,
  commandsFor,
  compactSummary,
  markContinued,
  matchingCommands,
  seededPrompt,
  slashQuery,
  summaryOf,
} from "./slash-commands";
import type { AgentReply, ThreadMessage } from "./types";

describe("commandsFor", () => {
  test("lists the agent's own commands and adds Folio Note's compact only when missing", () => {
    const session = sessionInfo({ commands: [{ name: "review", description: "Review code" }] });
    expect(commandsFor(session)).toEqual([
      { name: "review", description: "Review code", folio: false },
      FOLIO_COMPACT,
    ]);
  });

  test("the agent's own compact wins over Folio Note's", () => {
    const session = sessionInfo({ commands: [{ name: "compact", description: "Clear history but keep a summary" }] });
    expect(commandsFor(session)).toEqual([{ name: "compact", description: "Clear history but keep a summary", folio: false }]);
  });

  test("no session means no commands", () => {
    expect(commandsFor(null)).toEqual([]);
  });
});

describe("slashQuery", () => {
  test("opens only while the first word after / is being typed", () => {
    expect(slashQuery("/")).toBe("");
    expect(slashQuery("/Comp")).toBe("comp");
    expect(slashQuery("/compact now")).toBeNull();
    expect(slashQuery("hello /x")).toBeNull();
    expect(slashQuery(" /x")).toBeNull();
  });
});

describe("matchingCommands", () => {
  const commands = commandsFor(sessionInfo({ commands: [{ name: "review" }, { name: "pr-comments" }, { name: "init" }] }));

  test("names that start with the query come first", () => {
    expect(matchingCommands(commands, "r").map((command) => command.name)).toEqual(["review", "pr-comments"]);
    expect(matchingCommands(commands, "").length).toBe(4);
  });
});

describe("commandOf", () => {
  const commands = commandsFor(sessionInfo({ commands: [{ name: "review" }] }));

  test("finds a known command with its arguments", () => {
    expect(commandOf("/review main.ts", commands)?.name).toBe("review");
    expect(commandOf("/compact", commands)).toEqual(FOLIO_COMPACT);
  });

  test("plain text and unknown commands are ordinary messages", () => {
    expect(commandOf("/Users/sam/a.md is broken", commands)).toBeNull();
    expect(commandOf("review", commands)).toBeNull();
  });
});

describe("compactSummary and seededPrompt", () => {
  const compacted: ThreadMessage = {
    role: "agent",
    id: "a",
    running: false,
    parts: [
      { type: "text", itemId: "t", text: "We planned the trip." },
      { type: "compacted", text: "Compacted — continued in a new session", summary: "We planned the trip." },
    ],
  };
  const user: ThreadMessage = { role: "user", id: "u", text: "next", context: [] };

  test("a summary is waiting only right after a Folio Note compaction", () => {
    expect(compactSummary([user, compacted])).toBe("We planned the trip.");
    expect(compactSummary([compacted, user])).toBeNull();
    expect(compactSummary([])).toBeNull();
  });

  test("the summary goes in front of the next prompt", () => {
    const text = seededPrompt("We planned the trip.", "What next?");
    expect(text).toContain("We planned the trip.");
    expect(text.endsWith("What next?")).toBe(true);
  });
});

describe("markContinued", () => {
  test("the agent's summary text becomes the seed for the fresh session", () => {
    const reply: AgentReply = { role: "agent", id: "a", running: false, parts: [{ type: "text", itemId: "1", text: "  Short summary. " }] };
    expect(summaryOf(reply)).toBe("Short summary.");
    const marked = markContinued(reply, "Short summary.");
    expect(compactSummary([marked])).toBe("Short summary.");
    expect(marked.parts[marked.parts.length - 1]).toEqual({ type: "compacted", text: "Compacted — continued in a new session", summary: "Short summary." });
  });
});
