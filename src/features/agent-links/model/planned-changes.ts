import type { AgentLink } from "./agent-link-types";

export const WHAT_AGENTS_WILL_DO =
  "Your agents will offer to keep project notes in Folio Note and will tell you whenever they save something.";

export function plannedChanges(link: AgentLink): string[] {
  const changes = [
    `Adds (or replaces) the MCP server "${link.server_name}" in ${link.name}'s user settings, pointing at ${link.mcp_path}.`,
    `Runs: ${link.command}`,
  ];
  if (link.rules_file) {
    changes.push(`Adds a short block marked folio-note:start … folio-note:end to ${link.rules_file}. Nothing else in that file changes.`);
  }
  return changes;
}

export function linkState(link: AgentLink): string {
  if (!link.installed) return "Not installed";
  return link.connected ? "Connected" : "Not connected";
}

export function readyToConnect(links: AgentLink[]): AgentLink[] {
  return links.filter((link) => link.installed && !link.connected);
}
