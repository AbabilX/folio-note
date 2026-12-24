import { matchTier, NO_MATCH } from "../model/rank-matches";
import type { PaletteCommand } from "./palette-command";

const PREFIX = ">";
const GROUP_TIER = 4;

export function readActionQuery(query: string): string | null {
  return query.startsWith(PREFIX) ? query.slice(PREFIX.length).trim() : null;
}

function commandTier(command: PaletteCommand, wanted: string): number {
  const tier = matchTier(command.label.toLowerCase(), wanted);
  if (tier < NO_MATCH) return tier;
  const withGroup = `${command.group} ${command.label}`.toLowerCase();
  return matchTier(withGroup, wanted) < NO_MATCH ? GROUP_TIER : NO_MATCH;
}

export function matchCommands(commands: PaletteCommand[], query: string): PaletteCommand[] {
  const wanted = query.trim().toLowerCase();
  if (!wanted) return commands;
  return commands
    .map((command) => ({ command, tier: commandTier(command, wanted) }))
    .filter((entry) => entry.tier < NO_MATCH)
    .sort((a, b) => a.tier - b.tier)
    .map((entry) => entry.command);
}
