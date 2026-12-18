import { describe, expect, test } from "bun:test";
import { blockMathMarkdown, findBlockMath, findInlineMath, inlineMathMarkdown } from "./math-markdown";

describe("inline math", () => {
  test("dollar pairs become math", () => {
    expect(findInlineMath("$x^2$ rest")).toEqual({ raw: "$x^2$", latex: "x^2" });
    expect(findInlineMath("$$a+b$$ rest")).toEqual({ raw: "$$a+b$$", latex: "a+b" });
    expect(findInlineMath("$x\\$y$")?.latex).toBe("x\\$y");
  });

  test("money and spaced dollars stay text", () => {
    expect(findInlineMath("$5 and $10")).toBeUndefined();
    expect(findInlineMath("$ x$")).toBeUndefined();
    expect(findInlineMath("$x $")).toBeUndefined();
  });

  test("writes back with single dollars", () => {
    expect(inlineMathMarkdown(" x ")).toBe("$x$");
    expect(inlineMathMarkdown("")).toBe("");
  });
});

describe("block math", () => {
  test("a $$ block on its own lines", () => {
    expect(findBlockMath("$$\n\\int x\n$$\n\nnext")).toEqual({ raw: "$$\n\\int x\n$$\n", latex: "\\int x" });
    expect(findBlockMath("$$x$$")).toEqual({ raw: "$$x$$", latex: "x" });
  });

  test("text right after the block keeps it inline", () => {
    expect(findBlockMath("$$x$$\nmore")).toBeUndefined();
    expect(findBlockMath("$$\na\n\nb\n$$")).toBeUndefined();
  });

  test("writes back on separate lines", () => {
    expect(blockMathMarkdown("x")).toBe("$$\nx\n$$");
    expect(blockMathMarkdown("  ")).toBe("");
  });
});
