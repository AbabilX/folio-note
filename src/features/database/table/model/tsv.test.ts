import { describe, expect, test } from "bun:test";
import { parseTsv, toTsv } from "./tsv";

describe("tab separated text", () => {
  test("reads rows and columns and drops the last line break", () => {
    expect(parseTsv("a\tb\r\nc\t\r\n")).toEqual([["a", "b"], ["c", ""]]);
    expect(parseTsv("one")).toEqual([["one"]]);
    expect(parseTsv("")).toEqual([]);
  });

  test("a quoted cell keeps its tabs, line breaks and quotes", () => {
    expect(parseTsv('"a\nb"\t"say ""hi"""\n"x\ty"')).toEqual([["a\nb", 'say "hi"'], ["x\ty"]]);
  });

  test("a quote that never closes is plain text", () => {
    expect(parseTsv('"open\tb\nc')).toEqual([['"open', "b"], ["c"]]);
    expect(parseTsv('"a" b\tc')).toEqual([['"a" b', "c"]]);
  });

  test("a very long quoted cell is read quickly", () => {
    const long = 'x""\n'.repeat(500_000);
    const started = performance.now();
    expect(parseTsv(`"${long}"\tb`)[0][1]).toBe("b");
    expect(parseTsv(`"${long}`).length).toBeGreaterThan(1);
    expect(performance.now() - started).toBeLessThan(1500);
  });

  test("what is written is read back the same", () => {
    const cells = [["plain", "a\nb", '"quoted"'], ["", "ta\tb", "বাংলা"]];
    expect(parseTsv(toTsv(cells))).toEqual(cells);
  });
});
