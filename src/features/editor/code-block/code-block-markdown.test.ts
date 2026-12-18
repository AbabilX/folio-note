import { describe, expect, test } from "bun:test";
import { MarkdownManager } from "@tiptap/markdown";
import StarterKit from "@tiptap/starter-kit";
import { CodeBlock } from "./code-block-extension";

const manager = new MarkdownManager({
  extensions: [StarterKit.configure({ codeBlock: false }), CodeBlock],
});

function roundTrip(markdown: string) {
  return manager.serialize(manager.parse(markdown)).trim();
}

describe("code block markdown", () => {
  test("a fence with a language comes back unchanged", () => {
    const markdown = "```rust\nfn main() {\n    println!(\"হ্যালো\");\n}\n```";
    expect(roundTrip(markdown)).toBe(markdown);
  });

  test("a fence without a language stays plain", () => {
    expect(roundTrip("```\nplain text\n```")).toBe("```\nplain text\n```");
  });

  test("a language the picker does not know is kept", () => {
    expect(roundTrip("```haskell\nmain = pure ()\n```")).toBe("```haskell\nmain = pure ()\n```");
  });

  test("the language lands in the node attributes", () => {
    const doc = manager.parse("```ts\nconst a = 1\n```");
    expect(doc.content?.[0]).toMatchObject({ type: "codeBlock", attrs: { language: "ts" } });
  });
});
