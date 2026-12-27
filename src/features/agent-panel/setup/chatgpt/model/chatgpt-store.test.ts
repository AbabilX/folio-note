import { afterEach, beforeEach, expect, test } from "bun:test";
import { installAppWindow } from "../../../../../lib/testing/fake-app-window";
import type { ChatGptStatus } from "./chatgpt-api";
import { createChatGptStore } from "./chatgpt-store";

const signedOut: ChatGptStatus = { state: "signed_out", email: "", model: "", show_welcome: false };
const signedIn: ChatGptStatus = { state: "signed_in", email: "nila@example.com", model: "sol", show_welcome: true };

let calls: [string, unknown][] = [];
let answers: Record<string, () => unknown> = {};
let restore: () => unknown = () => undefined;

beforeEach(() => {
  calls = [];
  answers = { chatgpt_status: () => signedOut, chatgpt_sign_in: () => signedIn, chatgpt_welcome_seen: () => ({ ...signedIn, show_welcome: false }) };
  const names = ["status", "sign_in", "open_again", "cancel", "sign_out", "welcome_seen"].map((name) => `chatgpt_${name}`);
  restore = installAppWindow(Object.fromEntries(names.map((name) => [name, (args: unknown) => (calls.push([name, args]), answers[name]?.())])));
});
afterEach(() => restore());

test("signing in waits once and tells whether it worked", async () => {
  const store = createChatGptStore();
  const done = store.getState().signIn(true);
  expect(store.getState().step).toBe("waiting");
  expect(await store.getState().signIn(false)).toBe(false);
  expect(await done).toBe(true);
  expect(calls).toEqual([["chatgpt_sign_in", { another: true }]]);
  expect(store.getState()).toMatchObject({ step: "idle", status: signedIn, problem: null });
});

test("a failed sign-in shows words and what is still true here", async () => {
  answers.chatgpt_sign_in = () => Promise.reject("wrong_account");
  answers.chatgpt_status = () => ({ ...signedIn, show_welcome: false });
  const store = createChatGptStore();
  expect(await store.getState().signIn(false)).toBe(false);
  expect(store.getState().problem).toContain("different account");
  expect(store.getState().status?.state).toBe("signed_in");
});

test("signing out shows at once and keeps the email for the next time", async () => {
  let heard = (_: unknown) => {};
  answers.chatgpt_sign_out = () => new Promise((resolve) => (heard = resolve));
  const store = createChatGptStore();
  store.setState({ status: signedIn });
  const done = store.getState().signOut();
  expect(store.getState().status).toMatchObject({ state: "signed_out", email: "nila@example.com", show_welcome: false });
  await Promise.resolve();
  heard({ reached_server: false });
  expect(await done).toEqual({ reached_server: false });
});

test("the welcome is shown once", async () => {
  const store = createChatGptStore();
  store.setState({ status: signedIn });
  await store.getState().welcomeSeen();
  expect(store.getState().status?.show_welcome).toBe(false);
});
