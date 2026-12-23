import type { AgentLink } from "./agent-link-types";

export const WHAT_AGENTS_WILL_DO =
  "Your agents will offer to keep project notes in Folio Note and will tell you whenever they save something.";

function plannedConfigFileChanges(link: AgentLink): string[] {
  return [
    `Adds the MCP server "${link.server_name}" (pointing at ${link.mcp_path}) to ${link.config_file}. A copy of the file is kept next to it first.`,
    "Everything else in that file stays exactly as it is.",
    `Restart ${link.name} afterwards so it picks Folio Note up.`,
  ];
}

export function plannedChanges(link: AgentLink): string[] {
  if (link.config_file) return plannedConfigFileChanges(link);
  const changes = [
    `Adds (or replaces) the MCP server "${link.server_name}" in ${link.name}'s user settings, pointing at ${link.mcp_path}.`,
    `Runs: ${link.command}`,
  ];
  if (link.rules_file) {
    changes.push(`Adds a short block marked folio-note:start … folio-note:end to ${link.rules_file}. Nothing else in that file changes.`);
  }
  return changes;
}

export function needsRestart(links: AgentLink[], connectedIds: string[]): boolean {
  return links.some((link) => link.config_file !== null && connectedIds.includes(link.id));
}

export function linkState(link: AgentLink): string {
  if (!link.installed) return "Not installed";
  return link.connected ? "Connected" : "Not connected";
}

export function readyToConnect(links: AgentLink[]): AgentLink[] {
  return links.filter((link) => link.installed && !link.connected);
}

export function formatAgentNames(links: AgentLink[]): string {
  const names = links.map((link) => link.name);
  if (names.length <= 1) return names[0] ?? "";
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}
