import { afterEach, beforeEach, expect, test } from "bun:test";
import { installAppWindow, settle } from "../../lib/testing/fake-app-window";
import { useLockStore } from "../app-lock/lock-store";
import { makeRow } from "../database/model/test-fixtures";
import { useShareStore } from "./share-store";

const link = { url: "https://docs.ababilx.com/abcdefghjk", days: 7, updated_at: 1, expires_at: 2 };
const node = makeRow(1, "Trip").node;
const store = () => useShareStore.getState();

let calls: { name: string; args: Record<string, unknown> }[] = [];
let answers: Record<string, () => unknown> = {};
let restore: () => unknown;

beforeEach(() => {
  calls = [];
  answers = {
    get_page: () => ({ id: 1, title: "Trip", content: "" }),
    share_link: () => null,
    share_preview: () => ({ files: 0, bytes: 0, too_large: [], too_many: false, too_much: false }),
    share_send: () => link,
    list_databases: () => [],
  };
  const names = ["get_page", "share_link", "share_preview", "share_send", "share_set_days", "share_turn_off", "share_cancel", "list_nodes", "list_databases"];
  restore = installAppWindow(Object.fromEntries(names.map((name) => [name, (args) => (calls.push({ name, args }), answers[name]?.())])));
  Object.assign((window as never as { __TAURI_INTERNALS__: object }).__TAURI_INTERNALS__, { transformCallback: () => 1 });
  Object.assign(window, { __TAURI_EVENT_PLUGIN_INTERNALS__: { unregisterListener: () => undefined } });
  useLockStore.setState({ gate: "open" });
});
afterEach(() => {
  store().close();
  restore();
});

const sent = () => calls.filter((call) => call.name === "share_send").map((call) => call.args);

test("opening the panel sends nothing", async () => {
  await store().open(node);
  expect(calls.map((call) => call.name)).toEqual(["share_link", "get_page", "share_preview"]);
  expect(store()).toMatchObject({ step: "ready", link: null, days: 7 });
});

test("the first share has the chosen days, an update has none", async () => {
  await store().open(node);
  await store().chooseDays(15);
  await store().send();
  expect(sent()[0]).toMatchObject({ pageId: 1, title: "Trip", days: 15 });
  expect(store()).toMatchObject({ step: "ready", link });
  await store().send();
  expect(sent()[1].days).toBeNull();
});

test("changing the days of a link asks the server and keeps the old ones when it says no", async () => {
  answers.share_link = () => link;
  answers.share_set_days = () => Promise.reject("invalid_days");
  await store().open(node);
  await store().chooseDays(15);
  expect(store()).toMatchObject({ days: 7, link });
  expect(store().problem).toContain("end date");
  answers.share_set_days = () => ({ ...link, days: 15 });
  await store().chooseDays(15);
  expect(store()).toMatchObject({ days: 15, problem: null });
});

test("only a link that is not found is forgotten", async () => {
  answers.share_link = () => link;
  await store().open(node);
  for (const problem of ["try_later", "offline", "other_account", "server_error"]) {
    answers.share_send = () => Promise.reject(problem);
    await store().send();
    expect(store().link).toEqual(link);
    expect(store().problem).toBeTruthy();
  }
  answers.share_send = () => Promise.reject("not_found");
  await store().send();
  expect(store().link).toBeNull();
});

test("a locked app sends nothing, also when it locks while the page is put together", async () => {
  await store().open(node);
  useLockStore.setState({ gate: "locked" });
  await store().send();
  useLockStore.setState({ gate: "open" });
  answers.get_page = () => (useLockStore.setState({ gate: "locked" }), { id: 1, title: "Trip", content: "" });
  await store().send();
  expect(sent()).toEqual([]);
  expect(store()).toMatchObject({ step: "ready", problem: null });
});

test("closing stops what is being sent, and its answer is dropped", async () => {
  let finish: (value: unknown) => void = () => undefined;
  answers.share_send = () => new Promise((resolve) => (finish = resolve));
  await store().open(node);
  const sending = store().send();
  await settle();
  await settle();
  expect(store().step).toBe("sending");
  store().close();
  expect(calls.at(-1)?.name).toBe("share_cancel");
  finish(link);
  await sending;
  expect(store()).toMatchObject({ node: null, link: null });
});

test("turning off leaves no link", async () => {
  answers.share_link = () => link;
  await store().open(node);
  await store().turnOff();
  expect(store().link).toBeNull();
});

test("a page in the Trash says so", async () => {
  answers.get_page = () => Promise.reject("page_gone");
  await store().open(node);
  expect(store().problem).toContain("Trash");
  expect(store().preview).toBeNull();
});

const folder = { ...node, id: 7, kind: "folder" as const, title: "Days" };
const child = (id: number, more: object = {}) => ({ ...node, id, parent_id: 7, position: id, title: `N${id}`, ...more });
const inside = (count: number) => [folder, ...Array.from({ length: count }, (_, index) => child(index + 10))];
const named = (name: string) => calls.filter((call) => call.name === name);

test("a folder is shown with its items and sent as a folder", async () => {
  answers.list_nodes = () => inside(2);
  await store().open(folder);
  expect(store().folder?.items.map((item) => item.title)).toEqual(["N10", "N11"]);
  expect(Object.keys(JSON.parse(named("share_preview")[0].args.content as string))).toEqual(["folder"]);
  await store().send();
  expect(sent()[0]).toMatchObject({ pageId: 7, title: "Days", days: 7 });
  expect(JSON.parse(sent()[0].content as string).folder.items).toHaveLength(2);
});

test("a folder that does not fit is told at once, and its pages are not read", async () => {
  for (const count of [0, 6]) {
    answers.list_nodes = () => inside(count);
    await store().open(folder);
    expect(store()).toMatchObject({ step: "ready", preview: null, problem: null });
    expect(store().folder?.items).toHaveLength(count);
  }
  expect([...named("get_page"), ...named("share_preview")]).toEqual([]);
});

test("a folder that changed while the dialog was open is built again", async () => {
  answers.list_nodes = () => inside(2);
  await store().open(folder);
  for (const [count, words] of [[6, "5 pages and files"], [0, "no pages or files"]] as const) {
    answers.list_nodes = () => inside(count);
    await store().send();
    expect(sent()).toEqual([]);
    expect(store().problem).toContain(words);
    expect(store().folder?.items).toHaveLength(count);
  }
});

test("an item that nobody saw in the list is not sent before it was shown", async () => {
  answers.list_nodes = () => inside(2);
  await store().open(folder);
  answers.list_nodes = () => inside(3);
  answers.share_preview = () => ({ files: 9, bytes: 9, too_large: [], too_many: false, too_much: false });
  await store().send();
  expect(sent()).toEqual([]);
  expect(store()).toMatchObject({ step: "ready", preview: { files: 9 } });
  expect(store().folder?.items).toHaveLength(3);
  expect(store().problem).toContain("changed");
  await store().send();
  expect(JSON.parse(sent()[0].content as string).folder.items).toHaveLength(3);
});

test("a locked or closed panel sends no folder, also in the middle", async () => {
  answers.list_nodes = () => inside(2);
  await store().open(folder);
  answers.get_page = () => (useLockStore.setState({ gate: "locked" }), { id: 1, title: "", content: "" });
  await store().send();
  useLockStore.setState({ gate: "open" });
  answers.get_page = () => (store().close(), { id: 1, title: "", content: "" });
  await store().send();
  expect(sent()).toEqual([]);
  expect(store().node).toBeNull();
});
