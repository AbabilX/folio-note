import { useAgentPrefsStore } from "../../../../../stores/agent-prefs-store";
import { useAgentStore } from "../../../../../stores/agent-store";
import { applyOption } from "../../../model/session-actions";
import { restartSession } from "../../../model/session-lifecycle";
import { openRouterApi } from "./openrouter-api";
import type { OpenRouterStatus } from "./openrouter-view";

export const OPENROUTER_ID = "openrouter";

async function refreshAgents(): Promise<void> {
  await useAgentStore.getState().loadAgents().catch(() => undefined);
  if (useAgentPrefsStore.getState().agent === OPENROUTER_ID) await restartSession().catch(() => undefined);
}

export async function saveOpenRouterKey(key: string): Promise<OpenRouterStatus> {
  const status = await openRouterApi.saveKey(key);
  await refreshAgents();
  return status;
}

export async function removeOpenRouterKey(): Promise<OpenRouterStatus> {
  const status = await openRouterApi.clearKey();
  await refreshAgents();
  return status;
}

export async function chooseOpenRouterModel(model: string): Promise<OpenRouterStatus> {
  const status = await openRouterApi.setModel(model);
  useAgentPrefsStore.getState().setOption(OPENROUTER_ID, "model", model);
  const { session, running } = useAgentStore.getState();
  if (session?.agent !== OPENROUTER_ID) return status;
  const offered = session.options.some((option) => option.id === "model" && option.values.some((value) => value.id === model));
  if (offered) await applyOption("model", model);
  else if (!running) await restartSession().catch(() => undefined);
  return status;
}
