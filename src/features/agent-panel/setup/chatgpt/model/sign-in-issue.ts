import type { SetupIssue } from "../../../model/agent-types";
import { useChatGptStore } from "./chatgpt-store";
import { CHATGPT_ID } from "./chatgpt-text";

/** Why no session could start, when that is the ChatGPT sign-in. The panel shows its card for it. */
export async function chatGptSignInIssue(agentId: string): Promise<SetupIssue | null> {
  if (agentId !== CHATGPT_ID) return null;
  await useChatGptStore.getState().load();
  if (useChatGptStore.getState().status?.state === "signed_in") return null;
  return { kind: "sign_in", action: "sign_in", message: "Sign in to ChatGPT before sending a message." };
}
