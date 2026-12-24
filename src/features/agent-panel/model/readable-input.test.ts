import { describe, expect, test } from "bun:test";
import { readableInput } from "./readable-input";

const titleOf = (id: number) => ({ 7: "Content plan" })[id];

describe("readableInput", () => {
  test("row values read as names and values", () => {
    expect(readableInput({ page_id: 9, values: { Status: "done", Areas: ["Code", "বাংলা"], Budget: null } }, titleOf)).toBe("Status: done · Areas: Code, বাংলা · Budget: empty");
  });

  test("a new field shows its kind and options, not ids or its name again", () => {
    expect(readableInput({ database_id: 7, name: "Owner", kind: "select", options: ["A", "B"] }, titleOf)).toBe("Kind: select · Options: A, B");
  });

  test("a new database lists its fields and views by name", () => {
    const input = { space_id: 1, title: "Plan", fields: [{ name: "Platform", kind: "select" }, { name: "Budget", kind: "number" }], views: [{ kind: "board", name: "By status" }] };
    expect(readableInput(input, titleOf)).toBe("Fields: Platform, Budget · Views: By status");
  });

  test("text shows its first words, places show their name", () => {
    expect(readableInput({ page_id: 9, markdown: `## Hello\n\n${"long ".repeat(60)}` }, titleOf)).toMatch(/^Text: ## Hello long .*…$/);
    expect(readableInput({ node_id: 9, parent_id: 7 }, titleOf)).toBe("Into: Content plan");
    expect(readableInput({ node_id: 9, parent_id: null }, titleOf)).toBe("Into: top level");
  });

  test("line numbers, ticks and odd input", () => {
    expect(readableInput({ page_id: 9, start_line: 2, end_line: 4 }, titleOf)).toBe("lines 2–4");
    expect(readableInput({ page_id: 9, line: 3, checked: true }, titleOf)).toBe("line 3 · Checked: yes");
    for (const input of [null, "x", 5, [], {}]) expect(readableInput(input, titleOf)).toBe("");
  });

  test("never shows JSON", () => {
    const text = readableInput({ values: { deep: { er: { est: 1 } } }, list: [{ a: 1 }, { name: "n" }] }, titleOf);
    expect(text).not.toMatch(/[{}[\]"]/);
  });
});
