import type { ChatGptStatus } from "./chatgpt-api";

export const CHATGPT_ID = "chatgpt";
export const USAGE_PAGE = "https://chatgpt.com/settings/usage";
export const LEFT_AT_OPENAI = "Signed out here. OpenAI could not be reached, so disconnect Folio Note in your ChatGPT settings.";

const PROBLEMS = new Map<unknown, string>([
  ["declined", "Folio Note was not allowed to use your ChatGPT plan. Try again and allow it to use ChatGPT here."],
  ["too_late", "That took too long. Try again."],
  ["no_browser", "Could not open your browser. Try again."],
  ["refused", "The sign-in was not accepted. Try again."],
  ["wrong_account", "That was a different account than before. Choose “Use a different account” to change it."],
  ["not_trusted", "OpenAI's answer could not be checked, so nothing was saved. Is this computer's clock right?"],
  ["unreachable", "Could not reach OpenAI. Check your internet and try again."],
  ["not_saved", "The sign-in could not be saved on this computer. Try again."],
]);

/** What to say after a sign-in that did not work. Null when the person stopped it. */
export function signInProblem(problem: unknown): string | null {
  if (problem === "cancelled") return null;
  return PROBLEMS.get(problem) ?? "Could not sign in. Try again.";
}

export interface PlanLine {
  text: string;
  action: string;
  signedIn: boolean;
}

/** The line under the composer while ChatGPT is the agent. */
export function planLine(agentId: string, status: ChatGptStatus | null): PlanLine | null {
  if (agentId !== CHATGPT_ID || !status) return null;
  if (status.state === "signed_in") return { text: "Using ChatGPT plan", action: "Manage usage", signedIn: true };
  return { text: "Not signed in to ChatGPT", action: "Sign in", signedIn: false };
}
