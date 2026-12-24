import { expect, test } from "bun:test";
import { drawDiagrams } from "./print-diagrams";

function fakeRoot(sources: string[]) {
  const blocks = sources.map((source) => {
    const pre = { replaced: null as { className: string; innerHTML: string } | null, replaceWith: (next: never) => (pre.replaced = next) };
    return { textContent: source, parentElement: pre, ownerDocument: { createElement: () => ({ className: "", innerHTML: "" }) } };
  });
  return { root: { querySelectorAll: () => blocks } as unknown as HTMLElement, pres: blocks.map((block) => block.parentElement) };
}

test("a diagram is printed as a picture, always in light colours", async () => {
  const { root, pres } = fakeRoot(["flowchart LR"]);
  const schemes: string[] = [];
  await drawDiagrams(root, async (source, scheme) => {
    schemes.push(scheme);
    return { svg: `<svg data-from="${source}"></svg>` };
  });
  expect(schemes).toEqual(["light"]);
  expect(pres[0].replaced).toEqual({ className: "print-diagram", innerHTML: '<svg data-from="flowchart LR"></svg>' });
});

test("a diagram with a mistake keeps its source", async () => {
  const { root, pres } = fakeRoot(["bad", "  "]);
  await drawDiagrams(root, async () => ({ error: "no" }));
  expect(pres.map((pre) => pre.replaced)).toEqual([null, null]);
});
