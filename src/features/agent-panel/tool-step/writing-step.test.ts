import { describe, expect, test } from "bun:test";
import type { ToolCard } from "../model/agent-types";
import { isWritingToPage } from "./writing-step";

const card = (change: Partial<ToolCard>): ToolCard => ({ id: "t", title: "Edit", kind: "edit", status: "running", ...change });

describe("isWritingToPage", () => {
  test("a running page edit is writing", () => expect(isWritingToPage(card({ folio_tool: "edit_lines" }))).toBe(true));
  test("a running page create is writing", () => expect(isWritingToPage(card({ folio_tool: "create_page" }))).toBe(true));
  test("a finished edit is not writing", () => expect(isWritingToPage(card({ folio_tool: "edit_lines", status: "completed" }))).toBe(false));
  test("a running read is not writing", () => expect(isWritingToPage(card({ folio_tool: "read_page" }))).toBe(false));
  test("a running shell command is not writing", () => expect(isWritingToPage(card({ kind: "execute" }))).toBe(false));
});
