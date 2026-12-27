import { useAgentPrefsStore } from "../../../../../stores/agent-prefs-store";
import { useAgentStore } from "../../../../../stores/agent-store";
import { useToastStore } from "../../../../../stores/toast-store";
import { openExternalLink } from "../../../../editor/link-card/open-external-link";
import { cancelTurn } from "../../../model/send-message";
import { applyOption } from "../../../model/session-actions";
import { restartSession } from "../../../model/session-lifecycle";
import { CHATGPT_ID, LEFT_AT_OPENAI, USAGE_PAGE } from "./chatgpt-text";
import { useChatGptStore } from "./chatgpt-store";

const isActive = () => useAgentPrefsStore.getState().agent === CHATGPT_ID;

export function manageUsage(): void {
  openExternalLink(USAGE_PAGE);
}

export async function signInToChatGpt(another: boolean): Promise<void> {
  if (!(await useChatGptStore.getState().signIn(another))) return;
  await useAgentStore.getState().loadAgents();
  if (isActive()) await restartSession();
}

/** Ends the ChatGPT sign-in and tells whether OpenAI heard about it. */
export async function leaveChatGpt(): Promise<{ reached_server: boolean }> {
  if (isActive()) cancelTurn();
  const signedOut = await useChatGptStore.getState().signOut();
  const wasActive = isActive();
  await useAgentStore.getState().loadAgents();
  if (wasActive) await restartSession();
  return signedOut;
}

export async function signOutOfChatGpt(): Promise<void> {
  const { reached_server } = await leaveChatGpt();
  useToastStore.getState().show(reached_server ? "Signed out of ChatGPT" : LEFT_AT_OPENAI);
}

export async function chooseChatGptModel(model: string): Promise<void> {
  await useChatGptStore.getState().setModel(model);
  useAgentPrefsStore.getState().setOption(CHATGPT_ID, "model", model);
  if (useAgentStore.getState().session?.agent === CHATGPT_ID) await applyOption("model", model);
}
