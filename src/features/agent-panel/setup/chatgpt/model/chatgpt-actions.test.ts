import { afterEach, beforeEach, expect, test } from "bun:test";
import { installAppWindow } from "../../../../../lib/testing/fake-app-window";
import { useAgentPrefsStore } from "../../../../../stores/agent-prefs-store";
import { blankThread, useAgentStore } from "../../../../../stores/agent-store";
import { agentStatus, sessionInfo } from "../../../model/fixtures";
import { runTurn } from "../../../model/send-message";
import { setupFor } from "../../../model/setup";
import { signInToChatGpt } from "./chatgpt-actions";
import { useChatGptStore } from "./chatgpt-store";

const chatgpt = (ready: boolean) => agentStatus({ id: "chatgpt", name: "ChatGPT", transport: "chatgpt", ready, signed_in: ready, install: [] });
const status = (state: string) => ({ state, email: "nila@example.com", model: "sol", show_welcome: false });

let signedIn = false;
let signInFails = false;
let calls: string[] = [];
let restore: () => unknown = () => undefined;

beforeEach(() => {
  [signedIn, signInFails, calls] = [false, false, []];
  const answers: Record<string, () => unknown> = {
    list_agents: () => [chatgpt(signedIn)],
    chatgpt_status: () => status(signedIn ? "signed_in" : "ended"),
    chatgpt_sign_in: () => {
      if (signInFails) throw "unreachable";
      signedIn = true;
      return status("signed_in");
    },
    start_session: () => sessionInfo({ agent: "chatgpt" }),
    save_agent_thread: () => undefined,
    list_agent_threads: () => [],
    close_session: () => undefined,
  };
  restore = installAppWindow(Object.fromEntries(Object.entries(answers).map(([name, answer]) => [name, () => (calls.push(name), answer())])));
  Object.assign((globalThis as unknown as { window: { __TAURI_INTERNALS__: object } }).window.__TAURI_INTERNALS__, { transformCallback: () => 1, unregisterCallback: () => undefined });
  useAgentPrefsStore.setState({ agent: "chatgpt" });
  useAgentStore.setState({ agents: [chatgpt(false)], loaded: true, session: null, thread: blankThread(), running: false, exited: null });
  useChatGptStore.setState({ status: null, step: "idle", problem: null });
});
afterEach(() => restore());

const cardShown = () => setupFor(useAgentStore.getState().agents[0], useAgentStore.getState().session).status !== "ready";

test("after the sign-in the card is gone and a session is ready, without a restart", async () => {
  expect(cardShown()).toBe(true);
  await signInToChatGpt(false);
  expect(cardShown()).toBe(false);
  expect(calls).toContain("start_session");
  expect(useAgentStore.getState().session?.agent).toBe("chatgpt");
  expect(useAgentStore.getState().starting).toBe(false);
});

test("a sign-in that fails keeps the card and starts nothing", async () => {
  signInFails = true;
  await signInToChatGpt(false);
  expect(cardShown()).toBe(true);
  expect(useChatGptStore.getState().problem).toContain("try again");
  expect(calls).not.toContain("start_session");
});

test("a message after the sign-in ended gets the sign-in card, told once", async () => {
  await runTurn({ text: "hi", context: [], attachments: [], command: null });
  const reply = useAgentStore.getState().thread.messages[1];
  expect(reply.role === "agent" && reply.parts.map((part) => (part.type === "setup" ? part.issue.action : part.type))).toEqual(["sign_in"]);
  expect(useAgentStore.getState().running).toBe(false);
});
