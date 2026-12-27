import { leaveChatGpt } from "../../agent-panel/setup/chatgpt/model/chatgpt-actions";
import { useChatGptStore } from "../../agent-panel/setup/chatgpt/model/chatgpt-store";
import { LEFT_AT_OPENAI } from "../../agent-panel/setup/chatgpt/model/chatgpt-text";
import { useAccountStore } from "../account-store";

const LEFT_IN_LIST = "Signed out here. AbabilX could not be reached, so remove Folio Note from your device list in Talk.";

/** Whether somebody is signed in to ChatGPT on this computer right now. */
export async function chatGptIsHere(): Promise<boolean> {
  await useChatGptStore.getState().load();
  return useChatGptStore.getState().status?.state === "signed_in";
}

/** Signs out of AbabilX, and of ChatGPT when asked to. Returns what to tell the person. */
export async function leaveAccount(alsoChatGpt: boolean): Promise<string> {
  const leaving = useAccountStore.getState().signOut();
  // Both start at once: trouble with one never keeps the other signed in.
  const [account, chatGpt] = await Promise.allSettled([leaving, alsoChatGpt ? leaveChatGpt() : null]);
  if (account.status === "rejected") throw account.reason;
  if (chatGpt.status === "rejected") throw chatGpt.reason;
  const problems = [
    account.value.reached_server ? "" : LEFT_IN_LIST,
    chatGpt.value === null || chatGpt.value.reached_server ? "" : LEFT_AT_OPENAI,
  ].filter(Boolean);
  if (problems.length > 0) return problems.join(" ");
  return alsoChatGpt ? "Signed out of AbabilX and ChatGPT" : "Signed out";
}
