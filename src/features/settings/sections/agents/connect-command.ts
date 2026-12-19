import {
  AiBrain01Icon,
  CodeIcon,
  CommandLineIcon,
  CursorPointer01Icon,
  McpServerIcon,
  SparklesIcon,
} from "@hugeicons/core-free-icons";
import { IS_MAC } from "../../../../lib/shortcuts/platform";
import type { AgentId } from "../../model/settings-defaults";

export const AGENTS: { id: AgentId; name: string; icon: typeof CodeIcon }[] = [
  { id: "claude", name: "Claude Code", icon: AiBrain01Icon },
  { id: "gemini", name: "Gemini CLI", icon: SparklesIcon },
  { id: "codex", name: "Codex CLI", icon: CommandLineIcon },
  { id: "cursor", name: "Cursor", icon: CursorPointer01Icon },
  { id: "other", name: "Other MCP client", icon: McpServerIcon },
];

export interface ConnectInstructions {
  where: string;
  text: string;
}

function isWindowsPath(path: string) {
  return /^[A-Za-z]:\\/.test(path);
}

function quoted(path: string) {
  if (isWindowsPath(path)) return `"${path.replace(/["`$]/g, (character) => `\`${character}`)}"`;
  return `"${path.replace(/["\\$`]/g, (character) => `\\${character}`)}"`;
}

function serversJson(path: string) {
  return JSON.stringify({ mcpServers: { folio: { command: path, args: [] } } }, null, 2);
}

function shellLabel(path: string) {
  if (isWindowsPath(path)) return "PowerShell";
  return IS_MAC ? "Terminal" : "your terminal";
}

export function connectInstructions(agent: AgentId, path: string): ConnectInstructions {
  const shell = shellLabel(path);
  switch (agent) {
    case "claude":
      return { where: `Run this in ${shell}.`, text: `claude mcp add folio -- ${quoted(path)}` };
    case "codex":
      return { where: `Run this in ${shell}.`, text: `codex mcp add folio -- ${quoted(path)}` };
    case "gemini":
      return { where: "Add this to ~/.gemini/settings.json.", text: serversJson(path) };
    case "cursor":
      return { where: "Add this to ~/.cursor/mcp.json.", text: serversJson(path) };
    case "other":
      return { where: "Add this server to your MCP client's config.", text: serversJson(path) };
  }
}
