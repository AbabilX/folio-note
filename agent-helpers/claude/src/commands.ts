import { applyAccessMode, resetAllowed } from "./mode";
import { effortsOf, isAllowedChoice } from "./options";
import { answer, rejectAllPending } from "./permissions";
import { currentSession, startQuery } from "./session";
import { state } from "./state";
import { promptContent } from "./content";
import { forkSession } from "@anthropic-ai/claude-agent-sdk";
import { resumeTarget } from "./rewind";
import type { Attachment, HelperCommand, HelperStart } from "./types";
import { emit } from "./wire";

export async function handle(command: HelperCommand): Promise<void> {
  if (command.type === "start") {
    state.start = command;
    state.accessMode = command.access_mode ?? "manual";
    state.modeBeforePlan = state.accessMode === "plan" ? "manual" : state.accessMode;
    return startFrom(command);
  }
  if (command.type === "prompt") return prompt(command.text, command.attachments ?? []);
  if (command.type === "cancel") return cancel();
  if (command.type === "set_option") return setOption(command.option_id, command.value);
  if (command.type === "answer_permission") return answer(command.request_id, command.option_id);
  if (command.type === "set_access_mode") return applyAccessMode(command.mode);
  if (command.type === "reset_allowed") return resetAllowed();
  if (command.type === "shutdown") {
    rejectAllPending();
    state.query?.close();
    process.exit(0);
  }
}

async function startFrom(start: HelperStart): Promise<void> {
  try {
    state.sessionId = await resumeTarget(start, forkSession);
  } catch (error) {
    emit({ type: "exited", reason: String((error as Error)?.message ?? error) });
    process.exit(0);
  }
  if (start.fork_at && state.sessionId) emit({ type: "session_started", session_id: state.sessionId });
  return startQuery(start, state.sessionId);
}

function prompt(text: string, attachments: Attachment[]): void {
  if (state.turn) {
    emit({ type: "notice", text: "Claude is still working. Stop it first." });
    return;
  }
  state.turn = { started: Date.now(), steps: 0, interrupted: false };
  emit({ type: "turn_started" });
  state.lastEntry = state.inbox.push(promptContent(text, attachments));
}

async function cancel(): Promise<void> {
  if (!state.turn) return;
  state.turn.interrupted = true;
  rejectAllPending();
  await state.query?.interrupt().catch(() => undefined);
}

async function setOption(optionId: string, value: string): Promise<void> {
  if (!isAllowedChoice(currentSession().options, optionId, value)) {
    emit({ type: "notice", text: `Claude does not offer ${value} for ${optionId}.` });
    return;
  }
  try {
    if (optionId === "model") {
      await state.query?.setModel(value);
      state.choices.model = value;
      if (!effortsOf(state.models, value).includes(state.choices.effort)) state.choices.effort = "";
    } else if (optionId === "thought_level") {
      const effort = value === "default" ? undefined : value;
      await state.query?.applyFlagSettings({ effortLevel: effort } as never);
      state.choices.effort = effort ?? "";
    }
  } catch (error) {
    emit({ type: "notice", text: `Claude refused that setting: ${String((error as Error)?.message ?? error)}` });
  }
  emit({ type: "session_updated", session: currentSession() });
}
