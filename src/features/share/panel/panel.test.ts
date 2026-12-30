import { expect, test } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { FirstShare, type FirstShareProps } from "./first-share";
import { LiveLinkView, type LiveLinkViewProps } from "./live-link-view";
import { makeRow } from "../../database/model/test-fixtures";
import { Sending } from "./sending";

const nothing = () => undefined;
const preview = { files: 2, bytes: 2048, too_large: [], too_many: false, too_much: false };
const first = (props: Partial<FirstShareProps> = {}) =>
  renderToStaticMarkup(createElement(FirstShare, { name: "Nila", preview, days: 7, onDays: nothing, onShare: nothing, ...props }));
const live = (props: Partial<LiveLinkViewProps> = {}) =>
  renderToStaticMarkup(createElement(LiveLinkView, { link: { url: "https://docs.ababilx.com/abcdefghjk", days: 15, updated_at: Date.now(), expires_at: Date.now() + 9e8 }, preview, days: 15, isBusy: false, onDays: nothing, onUpdate: nothing, onTurnOff: nothing, ...props }));
const button = (html: string, label: string) => html.match(new RegExp(`<button[^>]*>${label}</button>`))?.[0] ?? "";

test("before the first share every honest word is there", () => {
  const html = first();
  for (const words of ["goes to AbabilX", "Anyone with the link can read it", "(Nila)", "AbabilX could read it", "deleted by itself after 7 days", "2 files, 2 KB"]) expect(html).toContain(words);
  expect(html.match(/aria-checked="true"[^>]*>7 days/)).toBeTruthy();
  expect(button(html, "Share page")).not.toContain("disabled");
});

test("a file that is too large is named and nothing can be sent", () => {
  const html = first({ preview: { ...preview, too_large: [{ name: "<b>film</b>.mp4", size: 3e7 }] } });
  expect(html).toContain("&lt;b&gt;film&lt;/b&gt;.mp4");
  expect(button(html, "Share page")).toContain("disabled");
  expect(button(first({ preview: null }), "Share page")).toContain("disabled");
});

test("a live link can be copied, opened, updated and turned off", () => {
  const html = live();
  expect(html).toContain('value="https://docs.ababilx.com/abcdefghjk"');
  for (const label of ["Copy", "Open", "Update link", "Turn off link"]) expect(button(html, label)).toBeTruthy();
  expect(button(live({ isBusy: true }), "Turn off link")).toContain("disabled");
});

test("sending shows the real amount in the liquid", () => {
  expect(renderToStaticMarkup(createElement(Sending, { progress: 0.42, onCancel: nothing }))).toContain('aria-valuenow="42"');
  expect(renderToStaticMarkup(createElement(Sending, { progress: undefined, onCancel: nothing }))).toContain('aria-busy="true"');
});

const folderOf = (count: number, title = "") => ({
  folder: { ...makeRow(1, "Trip").node, kind: "folder" as const },
  items: Array.from({ length: count }, (_, index) => ({ ...makeRow(index + 2, title || `N${index + 2}`).node })),
  leftOut: [],
});

test("a folder says folder and lists what goes and what does not", () => {
  const contents = { ...folderOf(2), leftOut: [{ kind: "folder" as const, title: "<b>Old</b>" }] };
  contents.items[0].title = "";
  const html = first({ isFolder: true, folder: contents });
  for (const words of ["this folder", "Untitled", "N3", "2 files, 2 KB of 25 MB", "Not sent: the folder “&lt;b&gt;Old&lt;/b&gt;”"]) expect(html).toContain(words);
  expect(html).not.toContain("this page");
  expect(button(html, "Share folder")).not.toContain("disabled");
});

test("a folder with more than 5 or nothing cannot be shared or updated", () => {
  const six = first({ isFolder: true, folder: folderOf(6), preview: null });
  expect(six).toContain("A shared folder can have 5 pages and files. This one has 6.");
  expect(button(six, "Share folder")).toContain("disabled");
  expect(first({ isFolder: true, folder: folderOf(0), preview: null })).toContain("This folder has no pages or files to share.");
  const html = live({ isFolder: true, folder: folderOf(6), preview: null });
  expect(button(html, "Update link")).toContain("disabled");
  for (const label of ["Copy", "Turn off link"]) expect(button(html, label)).not.toContain("disabled");
  expect(html).toContain("read this folder");
});

test("a thousand items do not make a thousand rows", () => {
  const html = first({ isFolder: true, folder: folderOf(1000), preview: null });
  expect(html.match(/<li class="share-item"/g)!.length).toBeLessThan(20);
  expect(html).toContain("and 990 more");
});

test("sending a folder says so", () => {
  expect(renderToStaticMarkup(createElement(Sending, { progress: undefined, isFolder: true, onCancel: nothing }))).toContain("Getting the folder ready");
});
