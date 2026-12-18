import { describe, expect, test } from "bun:test";
import type { TreeNode } from "../../../lib/types";
import { mentionLabel } from "./mention-label";

const page = { id: 7, kind: "page", title: "Roadmap", icon: "🚀", trashed_at: null } as TreeNode;

describe("mentionLabel", () => {
  test("uses the live page title and icon", () => {
    expect(mentionLabel([page], 7)).toEqual({ title: "Roadmap", icon: "🚀", missing: false });
  });

  test("an untitled page reads Untitled", () => {
    expect(mentionLabel([{ ...page, title: "" }], 7).title).toBe("Untitled");
  });

  test("a missing page reads Deleted page", () => {
    expect(mentionLabel([page], 8)).toEqual({ title: "Deleted page", icon: "", missing: true });
  });

  test("a trashed page or a folder counts as missing", () => {
    expect(mentionLabel([{ ...page, trashed_at: 3 }], 7).missing).toBe(true);
    expect(mentionLabel([{ ...page, kind: "folder" }], 7).missing).toBe(true);
  });
});
