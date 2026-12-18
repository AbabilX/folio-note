import { Channel, invoke } from "@tauri-apps/api/core";
import type { AgentEvent, AgentKind, AgentThread, FoundAgent, ThreadSummary } from "./types";

export interface RunRequest {
  threadId: string;
  agent: AgentKind;
  prompt: string;
  model: string;
  effort: string;
  allowWrites: boolean;
  sessionId: string;
}

export const agentApi = {
  detect: () => invoke<FoundAgent[]>("detect_agents"),
  mcpPath: () => invoke<string>("cairn_mcp_path"),
  run: (request: RunRequest, onEvent: (event: AgentEvent) => void) => {
    const events = new Channel<AgentEvent>();
    events.onmessage = onEvent;
    return invoke<void>("run_agent", { request, events });
  },
  stop: (threadId: string) => invoke<void>("stop_agent", { threadId }),
  listThreads: () => invoke<ThreadSummary[]>("list_agent_threads"),
  getThread: (id: string) => invoke<AgentThread>("get_agent_thread", { id }),
  saveThread: (thread: AgentThread) => invoke<void>("save_agent_thread", { thread }),
  deleteThread: (id: string) => invoke<void>("delete_agent_thread", { id }),
};
