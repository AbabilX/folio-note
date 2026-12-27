import { afterEach, beforeEach, expect, test } from "bun:test";
import { installAppWindow } from "../../../lib/testing/fake-app-window";
import { useAgentPrefsStore } from "../../../stores/agent-prefs-store";
import { useChatGptStore } from "../../agent-panel/setup/chatgpt/model/chatgpt-store";
import { chatGptIsHere, leaveAccount } from "./leave";

let calls: string[] = [];
let answers: Record<string, () => unknown> = {};
let restore: () => unknown = () => undefined;

const chatgpt = (state: string) => ({ state, email: "nila@example.com", model: "sol", show_welcome: false });

beforeEach(() => {
  calls = [];
  answers = {
    account_sign_out: () => ({ reached_server: true }),
    chatgpt_sign_out: () => ({ reached_server: true }),
    chatgpt_status: () => chatgpt("signed_in"),
    list_agents: () => [],
  };
  restore = installAppWindow(Object.fromEntries(Object.keys(answers).map((name) => [name, () => (calls.push(name), answers[name]())])));
  useAgentPrefsStore.setState({ agent: "claude" });
  useChatGptStore.setState({ status: null, step: "idle", problem: null });
});
afterEach(() => restore());

test("only a ChatGPT sign-in that is live right now is asked about", async () => {
  expect(await chatGptIsHere()).toBe(true);
  for (const state of ["signed_out", "ended"]) {
    answers.chatgpt_status = () => chatgpt(state);
    expect(await chatGptIsHere()).toBe(false);
  }
});

test("keeping ChatGPT leaves its sign-in alone", async () => {
  expect(await leaveAccount(false)).toBe("Signed out");
  expect(calls).toEqual(["account_sign_out"]);
});

test("leaving both signs out of both", async () => {
  useChatGptStore.setState({ status: chatgpt("signed_in") as never });
  expect(await leaveAccount(true)).toBe("Signed out of AbabilX and ChatGPT");
  expect(calls).toContain("account_sign_out");
  expect(calls).toContain("chatgpt_sign_out");
  expect(useChatGptStore.getState().status?.state).toBe("signed_out");
});

test("each service that was not reached is named", async () => {
  answers.account_sign_out = () => ({ reached_server: false });
  expect(await leaveAccount(true)).toContain("device list in Talk");
  answers.chatgpt_sign_out = () => ({ reached_server: false });
  const both = await leaveAccount(true);
  expect(both).toContain("device list in Talk");
  expect(both).toContain("your ChatGPT settings");
});

test("ChatGPT is removed even when the AbabilX sign-out fails", async () => {
  answers.account_sign_out = () => Promise.reject("broken");
  await expect(leaveAccount(true)).rejects.toBe("broken");
  expect(calls).toContain("chatgpt_sign_out");
});
