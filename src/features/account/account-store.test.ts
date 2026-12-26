import { afterEach, beforeEach, expect, test } from "bun:test";
import { installAppWindow } from "../../lib/testing/fake-app-window";
import { createAccountStore } from "./account-store";
import type { AccountStatus } from "./model/account-api";

const signedOut: AccountStatus = { available: true, state: "signed_out", name: "", username: "", picture: null };
const signedIn: AccountStatus = { available: true, state: "signed_in", name: "নীলা", username: "nila", picture: null };

const calls: string[] = [];
let answers: Record<string, () => unknown> = {};

let restore = () => undefined as unknown;
afterEach(() => restore());

const COMMANDS = ["status", "sign_in", "open_again", "cancel", "refresh", "sign_out", "forget"].map((name) => `account_${name}`);

beforeEach(() => {
  calls.length = 0;
  const heard = (command: string) => () => {
    calls.push(command);
    return answers[command]?.();
  };
  restore = installAppWindow(Object.fromEntries(COMMANDS.map((command) => [command, heard(command)])));
  answers = { account_status: () => signedOut, account_sign_in: () => signedIn };
});

test("a signed-out start asks this computer only", async () => {
  const store = createAccountStore();
  await store.getState().start();
  expect(calls).toEqual(["account_status"]);
  expect(store.getState().status).toEqual(signedOut);
});

test("a signed-in start checks the session once", async () => {
  answers.account_status = () => signedIn;
  answers.account_refresh = () => ({ ...signedIn, state: "ended" });
  const store = createAccountStore();
  await store.getState().start();
  expect(calls).toEqual(["account_status", "account_refresh"]);
  expect(store.getState().status?.state).toBe("ended");
});

test("signing in waits, then shows the account", async () => {
  let finish = (_: AccountStatus) => {};
  answers.account_sign_in = () => new Promise<AccountStatus>((resolve) => (finish = resolve));
  const store = createAccountStore();
  const done = store.getState().signIn();
  expect(store.getState().step).toBe("waiting");
  void store.getState().signIn();
  expect(calls).toEqual(["account_sign_in"]);
  await Promise.resolve();
  finish(signedIn);
  await done;
  expect(store.getState()).toMatchObject({ step: "idle", status: signedIn, problem: null });
});

test("a failed sign-in says why, a cancelled one says nothing", async () => {
  const store = createAccountStore();
  for (const [problem, words] of [
    ["unreachable", "Check your internet"],
    ["too_late", "took too long"],
    ["no_browser", "browser"],
    ["refused", "not accepted"],
    ["not_saved", "could not be saved"],
    ["something new", "Try again"],
  ]) {
    answers.account_sign_in = () => Promise.reject(problem);
    await store.getState().signIn();
    expect(store.getState().problem).toContain(words);
    expect(store.getState().step).toBe("idle");
  }
  answers.account_sign_in = () => Promise.reject("cancelled");
  await store.getState().signIn();
  expect(store.getState()).toMatchObject({ problem: null, step: "idle" });
});

test("signing out shows at once, before the server has heard it", async () => {
  let heard = (_: { reached_server: boolean }) => {};
  answers.account_sign_out = () => new Promise<{ reached_server: boolean }>((resolve) => (heard = resolve));
  const store = createAccountStore();
  store.setState({ status: { ...signedIn, picture: "data:image/png;base64,AA==" } });
  const done = store.getState().signOut();
  expect(store.getState().status).toEqual(signedOut);
  await Promise.resolve();
  heard({ reached_server: false });
  expect(await done).toEqual({ reached_server: false });
});

test("two checks at the same time are one request", async () => {
  answers.account_refresh = () => signedIn;
  const store = createAccountStore();
  store.setState({ status: signedIn });
  await Promise.all([store.getState().check(), store.getState().check()]);
  await store.getState().check();
  expect(calls).toEqual(["account_refresh", "account_refresh"]);
});

test("a slow check never brings back an account that signed out", async () => {
  let answer = (_: AccountStatus) => {};
  answers.account_refresh = () => new Promise<AccountStatus>((resolve) => (answer = resolve));
  answers.account_sign_out = () => ({ reached_server: true });
  const store = createAccountStore();
  store.setState({ status: signedIn });
  const check = store.getState().check();
  await store.getState().signOut();
  answer(signedIn);
  await check;
  expect(store.getState().status?.state).toBe("signed_out");
});

test("a check without the internet keeps what is shown", async () => {
  answers.account_refresh = () => Promise.reject("no");
  const store = createAccountStore();
  store.setState({ status: signedIn });
  await store.getState().check();
  expect(store.getState().status).toEqual(signedIn);
});

test("Remove clears an ended sign-in", async () => {
  const store = createAccountStore();
  store.setState({ status: { ...signedIn, state: "ended" } });
  await store.getState().forget();
  expect(calls).toEqual(["account_forget", "account_status"]);
  expect(store.getState().status).toEqual(signedOut);
});
