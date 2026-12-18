import { invoke } from "@tauri-apps/api/core";
import type { AgentLink } from "./agent-link-types";

export const agentLinksApi = {
  list: () => invoke<AgentLink[]>("list_agent_links"),
  connect: (id: string) => invoke<AgentLink>("connect_agent_link", { id }),
  disconnect: (id: string) => invoke<AgentLink>("disconnect_agent_link", { id }),
};
