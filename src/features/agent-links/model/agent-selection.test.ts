import { describe, expect, test } from "bun:test";
import type { AgentLink } from "./agent-link-types";
import { tickedLinks, toggleUnticked } from "./agent-selection";

function link(id: string): AgentLink {
  return { id, name: id, program: id, installed: true, connected: false, server_name: "folio", mcp_path: "/x", command: "", rules_file: null, config_file: null };
}

const ready = [link("claude"), link("claude-desktop"), link("gemini-cli")];

describe("tickedLinks", () => {
  test("every detected agent is ticked until the user unticks it", () => {
    expect(tickedLinks(ready, []).map((item) => item.id)).toEqual(["claude", "claude-desktop", "gemini-cli"]);
  });

  test("an unticked agent is left out and the order stays", () => {
    expect(tickedLinks(ready, ["claude-desktop"]).map((item) => item.id)).toEqual(["claude", "gemini-cli"]);
  });

  test("unticking everything leaves nothing to connect", () => {
    expect(tickedLinks(ready, ["claude", "claude-desktop", "gemini-cli"])).toEqual([]);
  });

  test("an agent that is no longer ready cannot be ticked back in", () => {
    expect(tickedLinks([link("claude")], ["gone"]).map((item) => item.id)).toEqual(["claude"]);
  });
});

describe("toggleUnticked", () => {
  test("a tick box flips between ticked and unticked", () => {
    expect(toggleUnticked([], "claude")).toEqual(["claude"]);
    expect(toggleUnticked(["claude"], "claude")).toEqual([]);
    expect(toggleUnticked(["a"], "b")).toEqual(["a", "b"]);
  });
});
