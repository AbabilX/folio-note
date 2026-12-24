import { beforeEach, describe, expect, test } from "bun:test";
import type { Attachment, TreeNode } from "../../../lib/types";
import { useToastStore } from "../../../stores/toast-store";
import { useTreeStore } from "../../../stores/tree-store";
import { parseLayout } from "../../page-menu/model/page-layout";
import { saveCover, uploadCover } from "./save-cover";

const node = { id: 7, layout: '{"font":"serif","small":false,"full":true}' } as TreeNode;
const picture = { id: "abc", name: "sea.png", mime: "image/png", kind: "image" } as Attachment;
const file = { name: "sea.png", size: 10 } as File;

const store = async (id: number, layout: string) => ({ ...node, id, layout });
const layoutNow = () => parseLayout(useTreeStore.getState().nodes[0].layout);

beforeEach(() => {
  useToastStore.getState().hide();
  useTreeStore.setState({ nodes: [node] });
});

describe("saving a cover", () => {
  test("keeps the other layout choices", async () => {
    await saveCover(7, { kind: "gradient", name: "dawn" }, store);
    expect(layoutNow()).toEqual({ font: "serif", small: false, full: true, cover: { kind: "gradient", name: "dawn" } });
  });

  test("removes the cover", async () => {
    await saveCover(7, { kind: "gradient", name: "dawn" }, store);
    await saveCover(7, undefined, store);
    expect(useTreeStore.getState().nodes[0].layout).not.toContain("cover");
  });

  test("tells the user when saving fails", async () => {
    await saveCover(7, undefined, async () => Promise.reject("This page is locked"));
    expect(useToastStore.getState().message).toBe("This page is locked");
  });

  test("an uploaded picture becomes the cover, centred", async () => {
    await uploadCover(7, file, async () => picture, store);
    expect(layoutNow().cover).toEqual({ kind: "image", id: "abc", y: 50 });
    expect(useToastStore.getState().message).toBeNull();
  });

  test("a file that is not a safe picture is refused", async () => {
    await uploadCover(7, file, async () => ({ ...picture, name: "x.svg", mime: "image/svg+xml" }), store);
    expect(layoutNow().cover).toBeUndefined();
    expect(useToastStore.getState().message).toContain("picture");
  });

  test("a failed upload is reported", async () => {
    await uploadCover(7, file, async () => Promise.reject(new Error("disk full")), store);
    expect(useToastStore.getState().message).toContain("sea.png");
  });
});

describe("saving feels instant", () => {
  test("shows the cover before the save returns", async () => {
    let finish: () => void = () => {};
    const slow = (id: number, layout: string) => new Promise<TreeNode>((resolve) => (finish = () => resolve({ ...node, id, layout })));
    const saving = saveCover(7, { kind: "gradient", name: "sea" }, slow);
    expect(layoutNow().cover).toEqual({ kind: "gradient", name: "sea" });
    finish();
    await saving;
  });

  test("puts the old cover back when the save fails", async () => {
    await saveCover(7, { kind: "gradient", name: "sea" }, async () => Promise.reject("disk full"));
    expect(layoutNow().cover).toBeUndefined();
    expect(layoutNow().font).toBe("serif");
  });
});
