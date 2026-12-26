import { describe, expect, test } from "bun:test";
import type { JSONContent } from "@tiptap/core";
import { headlessEditor } from "../table/headless-editor";
import { looksLikeMarkdown } from "./looks-like-markdown";
import { pastedMarkdown } from "./pasted-tasks";

function pasted(markdown: string): JSONContent[] {
  const editor = headlessEditor({ type: "paragraph" });
  editor.commands.insertContent(pastedMarkdown(markdown), { contentType: "markdown" });
  return editor.getJSON().content!.filter((node) => node.type !== "paragraph" || node.content);
}

function textOf(node: JSONContent | undefined): string {
  return node?.text ?? (node?.content ?? []).map(textOf).join("");
}

const NAMES: [string[], string][] = [
  [["TIP", "hint"], "💡"],
  [["NOTE", "Info"], "ℹ️"],
  [["SUCCESS", "check", "done"], "✅"],
  [["WARNING", "caution", "Attention"], "⚠️"],
  [["IMPORTANT"], "❗"],
  [["TODO", "example"], "📌"],
  [["QUESTION", "faq", "help"], "❓"],
  [["DANGER", "error", "bug", "failure", "fail", "missing"], "🔥"],
];

describe("pasted callouts", () => {
  test("GitHub and Obsidian names become callouts with the same icons as in Rust", () => {
    for (const [names, icon] of NAMES) {
      for (const name of names) {
        const [first, ...rest] = pasted(`> [!${name}]\n> সাবধান **now**`);
        expect([first.type, first.attrs?.icon, textOf(first), rest.length]).toEqual(["callout", icon, "সাবধান now", 0]);
      }
    }
  });

  test("a title becomes bold first text, like the Folio form", () => {
    const folio = pasted("> ⚠️ **Read this**\n> body");
    expect(pasted("> [!WARNING] Read this\n> body")).toEqual(folio);
    expect(pasted("> [!WARNING] Read this\n>\n> body")).toEqual(folio);
    expect(pasted("> [!WARNING] **Read this**\n> body")).toEqual(folio);
  });

  test("lists below stay, as a quote under the callout", () => {
    expect(pasted("> [!NOTE]\n> text\n>\n> - one\n\nafter").map((node) => node.type)).toEqual(["callout", "blockquote", "paragraph"]);
  });

  test("a foldable callout becomes a toggle", () => {
    const [toggle, after] = pasted("> [!FAQ]- Why <so>?\n> Because.\n>\n> - one\n\nafter");
    expect(toggle.content?.map((node) => node.type)).toEqual(["detailsSummary", "paragraph", "bulletList"]);
    expect([textOf(toggle.content![0]), textOf(toggle.content![1]), textOf(after)]).toEqual(["Why <so>?", "Because.", "after"]);
    expect(textOf(pasted("> [!faq]+\n> x")[0].content![0])).toBe("Faq");
  });

  test("unknown and escaped names stay quotes", () => {
    for (const markdown of ["> [!NOPE]\n> x", "> \\[!TIP\\] x", "> [!TIP]x", "> a\n> [!TIP]"]) {
      const [first] = pasted(markdown);
      expect(first.type).toBe("blockquote");
      expect(textOf(first)).toContain("[!");
    }
  });

  test("code is never changed", () => {
    const code = "> [!TIP]\n<details>\n<summary>x</summary>\n</details>";
    const [block] = pasted(`\`\`\`\n${code}\n\`\`\``);
    expect([block.type, textOf(block)]).toEqual(["codeBlock", code]);
  });
});

describe("quotes inside quotes", () => {
  test("22 levels are read at once, not in doubling time", () => {
    const started = performance.now();
    const [first] = pasted(`${"> ".repeat(22)}deep`);
    expect(performance.now() - started).toBeLessThan(500);
    expect([first.type, textOf(first)]).toEqual(["blockquote", "deep"]);
  });
});

describe("pasted toggles", () => {
  test("every common way to write one works", () => {
    for (const markdown of [
      "<details>\n<summary>Question?</summary>\n\nanswer\n\n</details>",
      "<details>\n<summary>Question?</summary>\nanswer\n</details>",
      "<details>\n\n  <summary>Question?</summary>\n\nanswer\n</details>",
      "<details open>\n<summary>Question?</summary>\n\nanswer\n\n</details>",
      "<details open><summary>Question?</summary>\nanswer</details>",
      "  <details>\n  <summary>Question?</summary>\n  answer\n  </details>",
      "<details><summary>Question?</summary>answer</details>",
      "<DETAILS>\n<SUMMARY>Question?</SUMMARY>\nanswer\n</DETAILS>",
      "<details>\n<summary><b>Question?</b></summary>\n\nanswer\n\n</details>",
      "<details>\r\n<summary>Question?</summary>\r\n\r\nanswer\r\n\r\n</details>",
    ]) {
      expect(looksLikeMarkdown(markdown)).toBe(true);
      const found = pasted(`${markdown}\nafter`);
      expect(found.map((node) => node.type)).toEqual(["details", "paragraph"]);
      expect(found[0].content!.map(textOf)).toEqual(["Question?", "answer"]);
    }
  });

  test("toggles nest, in any mix of forms, and sit in quotes", () => {
    const [outer, after] = pasted("<details><summary>a</summary>\n\n<details>\n<summary>b</summary>\ninner\n</details>\n\nlast\n\n</details>\n\nafter");
    expect(outer.content!.map((node) => node.type)).toEqual(["detailsSummary", "details", "paragraph"]);
    expect([textOf(outer.content![1].content![1]), textOf(after)]).toEqual(["inner", "after"]);
    expect(pasted("> <details>\n> <summary>a</summary>\n> x\n> </details>")[0].content![0].type).toBe("details");
  });

  test("a toggle inside a list keeps its text in a paragraph", () => {
    for (const markdown of ["- x\n\n  <details>\n  <summary>s</summary>\n  b\n  </details>", "- x\n\n  <details><summary>s</summary>\n\n  b\n\n  </details>"]) {
      const [list] = pasted(markdown);
      const toggle = list.content![0].content![1];
      expect([list.type, toggle?.type, toggle?.content?.map((node) => [node.type, textOf(node)])]).toEqual(["bulletList", "details", [["detailsSummary", "s"], ["paragraph", "b"]]]);
    }
  });

  test("callouts work inside a toggle and after a math block", () => {
    const [math, toggle] = pasted("$$\na^2\n$$\n\n<details>\n<summary>a</summary>\n\n> [!TIP]\n> x\n\n</details>");
    expect([math.type, toggle.content![1].type]).toEqual(["mathBlock", "callout"]);
  });

  test("a script in the summary stays text", () => {
    expect(pasted("<details>\n<summary><script>alert(1)</script></summary>\n\nx\n\n</details>").some((node) => node.type === "details")).toBe(false);
  });
});
