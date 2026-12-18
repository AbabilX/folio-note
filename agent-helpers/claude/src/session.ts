import { query, type McpServerConfig, type Options } from "@anthropic-ai/claude-agent-sdk";
import { sessionInfo } from "./options";
import { canUseTool, rejectAllPending, writeGuard } from "./permissions";
import { state } from "./state";
import { readMessage } from "./stream";
import type { HelperStart } from "./types";
import { emit } from "./wire";

const HIDDEN_COMMANDS = new Set(["model", "effort", "config", "login", "logout", "mcp", "fast", "usage", "color", "focus"]);

export function queryOptions(start: HelperStart, resume: string | null): Options {
  const mcpServers: Record<string, McpServerConfig> = {};
  for (const server of start.mcp_servers) mcpServers[server.name] = { type: "stdio", command: server.command, args: server.args };
  return {
    cwd: start.cwd,
    pathToClaudeCodeExecutable: start.claude_path,
    resume: resume ?? undefined,
    model: state.choices.model || undefined,
    permissionMode: state.choices.mode as Options["permissionMode"],
    includePartialMessages: true,
    canUseTool,
    hooks: { PreToolUse: [{ matcher: "mcp__cairn__.*", hooks: [writeGuard] }] },
    settingSources: ["user", "project", "local"],
    systemPrompt: { type: "preset", preset: "claude_code", append: start.system_prompt },
    mcpServers,
  };
}

export function currentSession() {
  return sessionInfo(state.models, state.choices, state.sessionId, state.commands);
}

export async function startQuery(start: HelperStart, resume: string | null): Promise<void> {
  const q = query({ prompt: state.inbox.messages(), options: queryOptions(start, resume) });
  state.query = q;
  void consume(q, start, resume);
  try {
    state.models = await q.supportedModels();
  } catch {}
  try {
    const commands = await q.supportedCommands();
    state.commands = commands.filter((c) => !HIDDEN_COMMANDS.has(c.name)).map((c) => ({ name: c.name, description: c.description ?? "" }));
  } catch {}
  if (!state.choices.model && state.models.length) state.choices.model = state.models[0].value;
  emit({ type: "session_ready", session: currentSession() });
}

async function consume(q: ReturnType<typeof query>, start: HelperStart, resume: string | null): Promise<void> {
  let reason: string | null = null;
  let heard = false;
  try {
    for await (const message of q) {
      heard = true;
      for (const event of readMessage(message)) emit(event);
    }
  } catch (error) {
    reason = String((error as Error)?.message ?? error);
  }
  if (state.query !== q) return;
  if (resume && !heard && /no conversation found/i.test(reason ?? "")) {
    emit({ type: "notice", text: "Claude Code no longer has this conversation, so a new one started. It does not remember the messages above." });
    await startQuery(start, null);
    return;
  }
  endAfterExit(reason);
}

function endAfterExit(reason: string | null): void {
  rejectAllPending();
  if (state.turn) {
    emit({ type: "turn_ended", end: { status: "failed", message: reason ?? "Claude Code stopped.", seconds: 0, steps: state.turn.steps } });
    state.turn = null;
  }
  emit({ type: "exited", reason });
  process.exit(0);
}
