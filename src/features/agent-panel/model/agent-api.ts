import { Channel, invoke } from "@tauri-apps/api/core";
import type { AccessMode, AgentEvent, AgentStatus, Rewind, SessionInfo } from "./agent-types";
import type { WireAttachment } from "./attachments";
import type { AgentThread, ThreadSummary } from "./types";

type EventHandler = (event: AgentEvent) => void;

function channelFor(onEvent: EventHandler): Channel<AgentEvent> {
  const events = new Channel<AgentEvent>();
  events.onmessage = onEvent;
  return events;
}

export const agentApi = {
  listAgents: () => invoke<AgentStatus[]>("list_agents"),
  installAgent: (agent: string) => invoke<AgentStatus>("install_agent", { agent }),
  signInAgent: (agent: string) => invoke<AgentStatus>("sign_in_agent", { agent }),
  saveSecret: (name: string, value: string) => invoke<void>("save_agent_secret", { name, value }),
  clearSecret: (name: string) => invoke<void>("clear_agent_secret", { name }),
  startSession: (agent: string, threadId: string, accessMode: AccessMode, onEvent: EventHandler, rewind?: Rewind) =>
    invoke<SessionInfo>("start_session", { agent, threadId, accessMode, rewind: rewind ?? null, events: channelFor(onEvent) }),
  sendPrompt: (threadId: string, text: string, attachments: WireAttachment[], onEvent: EventHandler) =>
    invoke<void>("send_prompt", { threadId, text, attachments, events: channelFor(onEvent) }),
  cancel: (threadId: string) => invoke<void>("cancel", { threadId }),
  setOption: (threadId: string, optionId: string, value: string) => invoke<SessionInfo>("set_option", { threadId, optionId, value }),
  setAccessMode: (threadId: string, mode: AccessMode) => invoke<SessionInfo>("set_access_mode", { threadId, mode }),
  resetAlwaysAllowed: (threadId: string) => invoke<SessionInfo>("reset_always_allowed", { threadId }),
  respondPermission: (threadId: string, requestId: string, optionId: string) =>
    invoke<void>("respond_permission", { threadId, requestId, optionId }),
  authenticate: (threadId: string, methodId: string) => invoke<SessionInfo>("authenticate", { threadId, methodId }),
  closeSession: (threadId: string) => invoke<void>("close_session", { threadId }),
  mcpPath: () => invoke<string>("folio_mcp_path"),
  listThreads: () => invoke<ThreadSummary[]>("list_agent_threads"),
  getThread: (id: string) => invoke<AgentThread>("get_agent_thread", { id }),
  saveThread: (thread: AgentThread) => invoke<void>("save_agent_thread", { thread }),
  deleteThread: (id: string) => invoke<void>("delete_agent_thread", { id }),
};
