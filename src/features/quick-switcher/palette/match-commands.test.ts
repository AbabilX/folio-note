import { describe, expect, test } from "bun:test";
import { matchCommands, readActionQuery } from "./match-commands";
import type { PaletteCommand } from "./palette-command";

const command = (label: string, group = "General"): PaletteCommand => ({ id: label, label, group, run: () => undefined });
const all = [command("New page"), command("New folder"), command("Change theme to Dark", "Theme"), command("Open settings: Data", "Settings")];
const labels = (query: string) => matchCommands(all, query).map((item) => item.label);

describe("readActionQuery", () => {
  test("only a leading > asks for actions", () => {
    expect(readActionQuery(">")).toBe("");
    expect(readActionQuery("> new ")).toBe("new");
    expect(readActionQuery("new > page")).toBeNull();
    expect(readActionQuery("")).toBeNull();
  });
});

describe("matchCommands", () => {
  test("an empty query keeps every command in order", () => {
    expect(labels("")).toEqual(all.map((item) => item.label));
  });

  test("a word start beats loose letters", () => {
    expect(labels("fol")).toEqual(["New folder"]);
    expect(labels("new")).toEqual(["New page", "New folder"]);
  });

  test("letters in order find it, and the group counts", () => {
    expect(labels("thdk")).toEqual(["Change theme to Dark"]);
    expect(labels("theme dark")).toEqual(["Change theme to Dark"]);
    expect(labels("settings data")).toEqual(["Open settings: Data"]);
  });

  test("nothing matches nonsense", () => {
    expect(labels("zzz")).toEqual([]);
  });
});
