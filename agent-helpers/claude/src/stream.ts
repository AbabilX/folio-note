import type { SDKMessage } from "@anthropic-ai/claude-agent-sdk";
import { accessModeOf, sdkModeOf } from "./access";
import { enterMode, sessionNow } from "./mode";
import { reconcileMode } from "./reconcile";
import { visibleCommands } from "./slash";
import { state } from "./state";
import { resultText, toolCard } from "./tools";
import type { AgentEvent, TurnStatus } from "./types";

const SIGN_IN_ERRORS = ["authentication_failed", "oauth_org_not_allowed", "billing_error"];
const SIGN_IN_TEXT = "Claude Code is not signed in. Click Sign in with Claude to connect your account.";
const HIDDEN_TOOL_ROWS = new Set(["AskUserQuestion"]);

export function readMessage(message: SDKMessage): AgentEvent[] {
  const m = message as any;
  if (m.parent_tool_use_id) return [];
  if (isTranscriptEntry(m)) state.lastEntry = String(m.uuid);
  if (m.type === "system") return systemEvents(m);
  if (m.type === "stream_event") return streamEvents(m.event);
  if (m.type === "assistant") return assistantEvents(m);
  if (m.type === "user") return toolResults(m.message?.content);
  if (m.type === "result") return resultEvents(m);
  return [];
}

function isTranscriptEntry(m: any): boolean {
  if (!m.uuid) return false;
  return m.type === "assistant" || m.type === "user" || (m.type === "system" && m.subtype === "compact_boundary");
}

function modeEvents(sdkMode: unknown): AgentEvent[] {
  const fix = reconcileMode(state.accessMode, accessModeOf(sdkMode as never));
  if (!fix) return [];
  if ("reassert" in fix) {
    void state.query?.setPermissionMode(sdkModeOf(fix.reassert)).catch(() => undefined);
    return [];
  }
  enterMode(fix.adopt);
  return [{ type: "session_updated", session: sessionNow() }];
}

function systemEvents(m: any): AgentEvent[] {
  if (m.subtype === "compact_boundary") return [{ type: "compacted" }];
  if (m.subtype === "status") return modeEvents(m.permissionMode);
  if (m.subtype === "commands_changed" && Array.isArray(m.commands)) {
    state.commands = visibleCommands(m.commands);
    return [{ type: "session_updated", session: sessionNow() }];
  }
  if (m.subtype !== "init" || !m.session_id || m.session_id === state.sessionId) return [];
  state.sessionId = String(m.session_id);
  return [{ type: "session_started", session_id: state.sessionId }];
}

function streamEvents(event: any): AgentEvent[] {
  if (event?.type === "message_start") state.currentMessage = String(event.message?.id ?? state.currentMessage);
  if (event?.type !== "content_block_delta") return [];
  const itemId = `${state.currentMessage}:${event.index}`;
  const delta = event.delta;
  if (delta?.type === "text_delta") {
    state.streamed.add(itemId);
    return [{ type: "message_delta", item_id: itemId, text: String(delta.text ?? "") }];
  }
  if (delta?.type === "thinking_delta") {
    state.streamed.add(itemId);
    return [{ type: "thought_delta", item_id: itemId, text: String(delta.thinking ?? "") }];
  }
  return [];
}

function assistantEvents(m: any): AgentEvent[] {
  const events: AgentEvent[] = [];
  if (m.error && SIGN_IN_ERRORS.includes(String(m.error))) {
    events.push({ type: "setup_needed", issue: { kind: "sign_in", message: SIGN_IN_TEXT, action: "claude" } });
  }
  const messageId = String(m.message?.id ?? "");
  const content: any[] = m.message?.content ?? [];
  content.forEach((block, index) => {
    const itemId = `${messageId}:${index}`;
    if (block.type === "text" && block.text && !state.streamed.has(itemId)) events.push({ type: "message_delta", item_id: itemId, text: block.text });
    if (block.type === "tool_use") {
      state.tools.set(block.id, { name: block.name, input: block.input });
      if (state.turn) state.turn.steps += 1;
      if (!HIDDEN_TOOL_ROWS.has(block.name)) {
        events.push({ type: "tool", tool: toolCard(block.id, block.name, block.input, "running") });
      }
    }
  });
  const usage = m.message?.usage;
  const used = usage ? (usage.input_tokens ?? 0) + (usage.cache_creation_input_tokens ?? 0) + (usage.cache_read_input_tokens ?? 0) + (usage.output_tokens ?? 0) : 0;
  if (used > 0) events.push({ type: "usage", usage: { context_used: used } });
  return events;
}

function toolResults(content: unknown): AgentEvent[] {
  if (!Array.isArray(content)) return [];
  return content
    .filter((block: any) => block?.type === "tool_result")
    .flatMap((block: any): AgentEvent[] => {
      const known = state.tools.get(block.tool_use_id) ?? { name: "tool", input: undefined };
      if (HIDDEN_TOOL_ROWS.has(known.name)) return [];
      const status = block.is_error ? "failed" : "completed";
      return [{ type: "tool", tool: toolCard(block.tool_use_id, known.name, known.input, status, resultText(block.content)) }];
    });
}

function resultEvents(m: any): AgentEvent[] {
  const usage = m.usage ?? {};
  const input = (usage.input_tokens ?? 0) + (usage.cache_read_input_tokens ?? 0) + (usage.cache_creation_input_tokens ?? 0);
  const cost = typeof m.total_cost_usd === "number" ? { cost_usd: m.total_cost_usd } : {};
  const events: AgentEvent[] = [{ type: "usage", usage: { input_tokens: input, output_tokens: usage.output_tokens ?? 0, ...cost } }];
  const turn = state.turn;
  const status: TurnStatus = turn?.interrupted ? "cancelled" : m.subtype === "success" && !m.is_error ? "completed" : "failed";
  const message = status === "failed" ? String(m.result || (m.errors ?? []).join("\n") || m.subtype) : undefined;
  const seconds = turn ? Math.round((Date.now() - turn.started) / 1000) : 0;
  if (state.lastEntry) events.push({ type: "checkpoint", id: state.lastEntry });
  events.push({ type: "turn_ended", end: { status, ...(message ? { message } : {}), seconds, steps: turn?.steps ?? 0 } });
  state.turn = null;
  state.lastEntry = null;
  state.tools.clear();
  state.streamed.clear();
  return events;
}
