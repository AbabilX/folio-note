import { useAgentPrefsStore } from "../../../stores/agent-prefs-store";
import { useAgentStore } from "../../../stores/agent-store";
import { useToastStore } from "../../../stores/toast-store";
import { defaultAfterPick } from "./access-mode";
import { agentApi } from "./agent-api";
import type { AccessMode } from "./agent-types";
import { firstOption, resetChoices } from "./options";
import { restartSession } from "./session-lifecycle";
import { orderedSetupAgents } from "./setup";
import { rememberThreadMode } from "./thread-mode";

function report(error: unknown) {
  useToastStore.getState().show(String(error));
}

export async function applyOption(optionId: string, value: string): Promise<void> {
  const store = useAgentStore.getState();
  if (!store.session || !optionId) return;
  try {
    const updated = await agentApi.setOption(store.thread.id, optionId, value);
    store.setSession(updated);
    useAgentPrefsStore.getState().setOption(updated.agent, optionId, value);
    const model = firstOption(updated, "model")?.current;
    if (model) store.setThread({ ...store.thread, model });
  } catch (error) {
    report(error);
  }
}

export async function resetAgentOptions(): Promise<void> {
  const store = useAgentStore.getState();
  const session = store.session;
  if (!session) return;
  const prefs = useAgentPrefsStore.getState();
  for (const choice of resetChoices(session)) {
    try {
      const updated = await agentApi.setOption(store.thread.id, choice.optionId, choice.value);
      store.setSession(updated);
      prefs.clearOption(updated.agent, choice.optionId);
    } catch (error) {
      report(error);
    }
  }
}

export async function chooseAccessMode(mode: AccessMode): Promise<void> {
  const prefs = useAgentPrefsStore.getState();
  prefs.setAccessMode(defaultAfterPick(mode, prefs.accessMode));
  const store = useAgentStore.getState();
  if (!store.session || store.exited) return rememberThreadMode(mode);
  try {
    const updated = await agentApi.setAccessMode(store.thread.id, mode);
    store.setSession(updated);
    rememberThreadMode(updated.access_mode);
  } catch (error) {
    report(error);
  }
}

export async function resetAlwaysAllowed(): Promise<void> {
  const store = useAgentStore.getState();
  if (!store.session || store.exited) return;
  try {
    store.setSession(await agentApi.resetAlwaysAllowed(store.thread.id));
  } catch (error) {
    report(error);
  }
}

export async function authenticateSession(methodId: string): Promise<{ ok: boolean; error?: string }> {
  const store = useAgentStore.getState();
  try {
    const updated = await agentApi.authenticate(store.thread.id, methodId);
    store.setSession(updated);
    store.setExited(null);
    if (!updated.needs_sign_in) store.setSetupIssue(null);
    await store.loadAgents();
    return { ok: !updated.needs_sign_in };
  } catch (error) {
    return { ok: false, error: String(error) };
  }
}

export async function quickSignIn(agentId: string, methodId: string): Promise<{ ok: boolean; error?: string }> {
  const store = useAgentStore.getState();
  const activeAcpAuth =
    store.session?.agent === agentId &&
    store.session.needs_sign_in &&
    store.session.auth_methods.some((method) => method.id === methodId);
  if (activeAcpAuth) return authenticateSession(methodId);
  try {
    const status = await agentApi.signInAgent(agentId);
    useAgentPrefsStore.getState().setAgent(agentId);
    store.setSetupIssue(null);
    store.setExited(null);
    await store.loadAgents();
    if (status.signed_in !== false) {
      await restartSession();
      return { ok: true };
    }
    return { ok: false, error: "Sign-in did not finish. Complete sign-in in your browser and try again." };
  } catch (error) {
    return { ok: false, error: String(error) };
  }
}

export async function installSingleAgent(agentId: string): Promise<boolean> {
  const store = useAgentStore.getState();
  if (store.installState[agentId]?.phase === "installing") return false;
  store.setInstallProgress(agentId, { phase: "installing" });
  try {
    await agentApi.installAgent(agentId);
    useAgentStore.getState().setInstallProgress(agentId, { phase: "done" });
    const list = await useAgentStore.getState().loadAgents();
    const installed = list.find((item) => item.id === agentId);
    if (installed?.ready && installed.signed_in !== false) {
      useAgentPrefsStore.getState().setAgent(agentId);
      await restartSession();
    }
    return true;
  } catch (error) {
    useAgentStore.getState().setInstallProgress(agentId, { phase: "error", error: String(error) });
    return false;
  }
}

export async function installAllMissingAgents(): Promise<void> {
  const store = useAgentStore.getState();
  const missing = orderedSetupAgents(store.agents).filter((agent) => !agent.found);
  if (missing.length === 0) return;

  for (const agent of missing) {
    store.setInstallProgress(agent.id, { phase: "installing" });
  }

  await Promise.allSettled(
    missing.map(async (agent) => {
      try {
        await agentApi.installAgent(agent.id);
        useAgentStore.getState().setInstallProgress(agent.id, { phase: "done" });
      } catch (error) {
        useAgentStore.getState().setInstallProgress(agent.id, { phase: "error", error: String(error) });
      }
    }),
  );

  const list = await useAgentStore.getState().loadAgents();
  const activeId = useAgentPrefsStore.getState().agent;
  const active = list.find((item) => item.id === activeId);
  if (active?.ready && active.signed_in !== false) {
    await restartSession();
  }
}

export async function saveAgentSecret(agentId: string, name: string, value: string): Promise<boolean> {
  try {
    await agentApi.saveSecret(name, value);
    await useAgentStore.getState().loadAgents();
    if (useAgentPrefsStore.getState().agent === agentId) await restartSession();
    return true;
  } catch (error) {
    report(error);
    return false;
  }
}

export async function clearAgentSecret(agentId: string, name: string): Promise<boolean> {
  try {
    await agentApi.clearSecret(name);
    await useAgentStore.getState().loadAgents();
    if (useAgentPrefsStore.getState().agent === agentId) await restartSession();
    return true;
  } catch (error) {
    report(error);
    return false;
  }
}
