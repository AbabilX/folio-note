import { describe, expect, test } from "bun:test";
import { decodeSummary, encodeSummary, findToggle, toggleMarkdown } from "./toggle-markdown";

describe("toggle markdown", () => {
  test("finds the summary and the inner text", () => {
    const found = findToggle("<details><summary>Plan</summary>\n\nBody\n\n</details>\n\nAfter");
    expect(found).toEqual({ raw: "<details><summary>Plan</summary>\n\nBody\n\n</details>\n", summary: "Plan", inner: "\nBody\n" });
  });

  test("nested toggles close at the right line", () => {
    const source = "<details><summary>A</summary>\n\n<details><summary>B</summary>\n\nx\n\n</details>\n\n</details>";
    expect(findToggle(source)?.inner).toBe("\n<details><summary>B</summary>\n\nx\n\n</details>\n");
  });

  test("a closing tag inside a code fence does not close it", () => {
    const source = "<details><summary>A</summary>\n\n```\n</details>\n```\n\n</details>";
    expect(findToggle(source)?.inner).toBe("\n```\n</details>\n```\n");
  });

  test("text may follow the opening line directly, but a summary is needed", () => {
    expect(findToggle("<details><summary>A</summary>\ntext\n</details>")).toEqual({ raw: "<details><summary>A</summary>\ntext\n</details>", summary: "A", inner: "text" });
    expect(findToggle("<details>\n\n</details>")).toBeUndefined();
  });

  test("an unclosed toggle runs to the end", () => {
    expect(findToggle("<details><summary>A</summary>\n\nrest")?.inner).toBe("\nrest");
  });

  test("summary text is escaped and read back", () => {
    expect(encodeSummary("a < b & c")).toBe("a &lt; b &amp; c");
    expect(decodeSummary("a &lt; b &amp;lt; c")).toBe("a < b &lt; c");
    expect(toggleMarkdown("T", "x")).toBe("<details><summary>T</summary>\n\nx\n\n</details>");
  });
});
