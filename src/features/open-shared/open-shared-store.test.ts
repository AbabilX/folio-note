import { afterEach, beforeEach, expect, test } from "bun:test";
import { installAppWindow } from "../../lib/testing/fake-app-window";
import { useSpacesStore } from "../../stores/spaces-store";
import { useTreeStore } from "../../stores/tree-store";
import { useLockStore } from "../app-lock/lock-store";
import { makeRow } from "../database/model/test-fixtures";
import { useProfileStore } from "../profile/profile-store";
import { useShareStore } from "../share/share-store";
import { useOpenSharedStore } from "./open-shared-store";
import { canShowShared } from "./use-waiting-link";

const store = () => useOpenSharedStore.getState();
const shared = (doc: unknown) => ({ title: "Trip", owner: "Nila", files: 1, bytes: 9, content: { page: { icon: "", layout: {}, doc } } });
const good = shared({ type: "doc", content: [{ type: "paragraph" }] });

let calls: { name: string; args: Record<string, unknown> }[] = [];
let answers: Record<string, () => unknown> = {};
let restore: () => unknown;
const documentBefore = globalThis.document;

beforeEach(() => {
  calls = [];
  answers = { look_at_shared: () => good, save_shared: () => makeRow(5, "Trip").node, list_nodes: () => [makeRow(5, "Trip").node] };
  const names = ["look_at_shared", "save_shared", "close_shared", "list_nodes"];
  restore = installAppWindow(Object.fromEntries(names.map((name) => [name, (args) => (calls.push({ name, args }), answers[name]?.())])));
  Object.assign((window as never as { __TAURI_INTERNALS__: object }).__TAURI_INTERNALS__, { transformCallback: () => 1 });
  Object.assign(window, { __TAURI_EVENT_PLUGIN_INTERNALS__: { unregisterListener: () => undefined } });
  useSpacesStore.setState({ spaces: [{ id: 1, name: "Home", icon: "", position: 0, theme: "" }, { id: 2, name: "Work", icon: "", position: 1, theme: "" }], activeSpaceId: 1 });
});
afterEach(() => {
  store().close();
  restore();
  Object.assign(globalThis, { document: documentBefore });
});

test("a link is shown first and saved only when asked, in the chosen space", async () => {
  await store().look(" https://docs.ababilx.com/abcdefghjk ");
  expect(calls.map((call) => call.name)).toEqual(["look_at_shared"]);
  expect(store()).toMatchObject({ step: "asking", spaceId: 1, problem: null });
  store().chooseSpace(2);
  await store().save();
  expect(calls.find((call) => call.name === "save_shared")?.args.spaceId).toBe(2);
  expect(store().step).toBe("closed");
  expect(useSpacesStore.getState().activeSpaceId).toBe(2);
  expect(useTreeStore.getState().selectedId).toBe(5);
});

test("the Share panel of another page does not stay in front of the saved copy", async () => {
  useShareStore.setState({ node: makeRow(9, "Other").node });
  await store().look("x");
  await store().save();
  expect(useShareStore.getState().node).toBe(null);
});

test("an evil page is never handed over for saving", async () => {
  answers.look_at_shared = () => shared({ type: "doc", content: [{ type: "script" }] });
  await store().look("x");
  expect(store().problem).toContain("Nothing was saved");
  await store().save();
  expect(calls.some((call) => call.name === "save_shared")).toBe(false);
});

test("a failed save keeps the window open, so it can be tried again", async () => {
  answers.save_shared = () => Promise.reject("offline");
  await store().look("x");
  await store().save();
  expect(store().step).toBe("asking");
  expect(store().problem).toContain("internet");
});

test("a link waits for the lock, the welcome and the window that is open now", async () => {
  let welcome: object | null = null;
  Object.assign(globalThis, { document: { querySelector: () => welcome } });
  useLockStore.setState({ gate: "open" });
  useProfileStore.setState({ loaded: true });
  expect(canShowShared()).toBe(true);
  useLockStore.setState({ gate: "locked" });
  expect(canShowShared()).toBe(false);
  useLockStore.setState({ gate: "open" });
  welcome = {};
  expect(canShowShared()).toBe(false);
  welcome = null;
  useProfileStore.setState({ loaded: false });
  expect(canShowShared()).toBe(false);
  useProfileStore.setState({ loaded: true });
  await store().look("x");
  expect(canShowShared()).toBe(false);
});

const trip = { title: "Trip", owner: "", files: 0, bytes: 0, content: { folder: { icon: "", items: [{ kind: "file", title: "a.pdf", icon: "", file: "abc" }] } } };

test("a shared folder is saved as a folder and opened in the sidebar", async () => {
  const saved = { ...makeRow(5, "Trip").node, kind: "folder" as const };
  answers.look_at_shared = () => trip;
  answers.save_shared = () => saved;
  answers.list_nodes = () => [saved];
  useTreeStore.setState({ openFolders: [] });
  await store().look("x");
  await store().save();
  expect(JSON.parse(calls.find((call) => call.name === "save_shared")?.args.content as string)).toEqual(trip.content);
  expect(useTreeStore.getState()).toMatchObject({ targetId: 5, openFolders: [5] });
});

test("a hostile folder is never handed over for saving", async () => {
  answers.look_at_shared = () => ({ ...trip, content: { folder: { icon: "", items: Array(6).fill(trip.content.folder.items[0]) } } });
  await store().look("x");
  expect(store()).toMatchObject({ content: null, step: "asking" });
  expect(store().problem).toContain("Nothing was saved");
});
