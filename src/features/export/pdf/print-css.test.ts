import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const read = (name: string) => readFileSync(new URL(name, import.meta.url), "utf8");
const css = `${read("./print.css")}\n${read("./print-blocks.css")}`;

function rulesOf(selector: string): string {
  return css
    .split("}")
    .filter((rule) => rule.slice(0, rule.lastIndexOf("{")).trim().endsWith(selector))
    .join("\n");
}

describe("the printed page", () => {
  test("a callout is running text, so bold words, code and links do not become columns", () => {
    const callout = rulesOf("#folio-print-root .callout");
    expect(callout).toContain("background:");
    expect(callout).not.toContain("flex");
    expect(rulesOf("#folio-print-root .callout::before")).toContain("position: absolute");
  });

  test("is drawn for white paper in every theme", () => {
    const root = rulesOf("#folio-print-root");
    expect(root).toContain("color-scheme: light");
    expect(root).toContain("--text: #1f1f1f");
  });

  test("a long address breaks instead of running over the text beside it", () => {
    expect(rulesOf("#folio-print-root .print-body")).toContain("overflow-wrap: break-word");
  });
});
