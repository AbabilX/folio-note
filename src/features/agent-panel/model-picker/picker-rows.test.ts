import { describe, expect, test } from "bun:test";
import { buildRows, chipParts, moveInList, stepIndex } from "./picker-rows";

const found = (names: string[]) =>
  ["claude", "gemini", "codex", "cursor-agent"].map((name) => ({ name, path: "", found: names.includes(name) }));

const prefs = { agent: "claude", models: { claude: "sonnet" }, effort: "high", efforts: {}, allowWrites: true };

function rowsFor(query: string, installed = ["claude", "gemini"]) {
  return buildRows({ found: found(installed), query, prefs });
}

describe("buildRows", () => {
  test("groups models under a header per agent", () => {
    const rows = rowsFor("");
    expect(rows[0]).toMatchObject({ kind: "header", name: "Claude Code" });
    expect(rows.filter((row) => row.kind === "model" && row.agentId === "claude")).toHaveLength(4);
    expect(rows.some((row) => row.kind === "header" && row.name === "Gemini CLI")).toBe(true);
  });

  test("marks the selected model and shows its effort", () => {
    const sonnet = rowsFor("").find((row) => row.kind === "model" && row.modelId === "sonnet");
    expect(sonnet).toMatchObject({ selected: true, variant: "High", editable: true });
  });

  test("other models show the default effort", () => {
    const opus = rowsFor("").find((row) => row.kind === "model" && row.modelId === "opus");
    expect(opus).toMatchObject({ selected: false, variant: "Medium" });
  });

  test("models without options have no variant and no edit", () => {
    const gemini = rowsFor("").find((row) => row.kind === "model" && row.agentId === "gemini");
    expect(gemini).toMatchObject({ variant: "", editable: false });
  });

  test("an agent that is not installed shows its install command", () => {
    const rows = rowsFor("", ["claude"]);
    const index = rows.findIndex((row) => row.kind === "header" && row.name === "Gemini CLI");
    expect(rows[index + 1]).toMatchObject({ kind: "note" });
    expect((rows[index + 1] as { text: string }).text).toContain("npm install -g @google/gemini-cli");
  });

  test("ends with the coming soon keys row", () => {
    expect(rowsFor("").at(-1)).toMatchObject({ kind: "keys" });
  });

  test("a search keeps only matching models and drops notes and keys", () => {
    expect(rowsFor("haiku", ["gemini"])).toEqual([]);
    expect(rowsFor("haiku").map((row) => row.kind)).toEqual(["header", "model"]);
  });

  test("searching an agent name lists all its models", () => {
    expect(rowsFor("gemini").filter((row) => row.kind === "model")).toHaveLength(1);
  });
});

describe("chipParts", () => {
  test("shows the model and its effort", () => {
    expect(chipParts(prefs)).toEqual({ name: "Sonnet", variant: "High" });
  });

  test("shows Read only when writes are off", () => {
    expect(chipParts({ ...prefs, allowWrites: false })).toEqual({ name: "Sonnet", variant: "Read only" });
  });

  test("the default model is named after its agent", () => {
    expect(chipParts({ ...prefs, models: {} }).name).toBe("Claude Code");
  });

  test("an agent without effort shows no variant", () => {
    expect(chipParts({ ...prefs, agent: "gemini", models: {} })).toEqual({ name: "Gemini CLI", variant: "" });
  });
});

describe("stepIndex", () => {
  const rows = rowsFor("");
  const firstModel = rows.findIndex((row) => row.kind === "model");

  test("skips headers", () => {
    expect(stepIndex(rows, 0, 1)).toBe(firstModel);
  });

  test("moves to the next model", () => {
    expect(stepIndex(rows, firstModel, 1)).toBe(firstModel + 1);
  });

  test("wraps around", () => {
    const lastModel = rows.map((row) => row.kind).lastIndexOf("model");
    expect(stepIndex(rows, lastModel, 1)).toBe(firstModel);
    expect(stepIndex(rows, firstModel, -1)).toBe(lastModel);
  });

  test("returns -1 when nothing can be selected", () => {
    expect(stepIndex([], -1, 1)).toBe(-1);
  });
});

describe("moveInList", () => {
  test("wraps in both directions", () => {
    expect(moveInList(4, 3, 1)).toBe(0);
    expect(moveInList(4, 0, -1)).toBe(3);
  });
});
