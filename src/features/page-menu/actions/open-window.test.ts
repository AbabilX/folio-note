import { expect, test } from "bun:test";
import type { TreeNode } from "../../../lib/types";
import { pageWindowOptions } from "./open-window";

const node = { id: 7, space_id: "home", title: "" } as unknown as TreeNode;

test("on Windows a page window is kept above the taskbar", () => {
  expect(pageWindowOptions(node, false)).toMatchObject({ center: true, preventOverflow: true, title: "Untitled" });
});

test("on macOS a page window opens where it always did", () => {
  const options = pageWindowOptions(node, true);
  expect(options).not.toHaveProperty("center");
  expect(options).not.toHaveProperty("preventOverflow");
  expect(options.titleBarStyle).toBe("overlay");
});
