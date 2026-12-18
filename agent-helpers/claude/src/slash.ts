import type { SlashCommand } from "./types";

const HIDDEN_COMMANDS = new Set(["model", "effort", "config", "login", "logout", "mcp", "fast", "usage", "color", "focus"]);

export function visibleCommands(commands: { name: string; description?: string }[]): SlashCommand[] {
  return commands
    .filter((command) => !HIDDEN_COMMANDS.has(command.name) && !command.name.startsWith("_"))
    .map((command) => ({ name: command.name, description: command.description ?? "" }));
}
