import { Node, type JSONContent, type MarkdownToken } from "@tiptap/core";
import { findToggle, toggleMarkdown } from "./toggle-markdown";

function summaryText(summary: JSONContent | undefined): string {
  return (summary?.content ?? []).map((part) => part.text ?? "").join("");
}

function asBlock(token: MarkdownToken): MarkdownToken {
  return token.type === "text" ? { ...token, type: "paragraph" } : token;
}

export const ToggleSummaryNode = Node.create({
  name: "detailsSummary",
  content: "text*",
  marks: "",
  defining: true,
  isolating: true,

  parseHTML() {
    return [{ tag: "summary" }];
  },

  renderHTML() {
    return ["summary", { class: "toggle-summary" }, 0];
  },
});

export const ToggleNode = Node.create({
  name: "details",
  group: "block",
  content: "detailsSummary block+",
  defining: true,

  parseHTML() {
    return [{ tag: "details" }];
  },

  renderHTML() {
    return ["details", { class: "toggle-block", open: "open" }, 0];
  },

  markdownTokenizer: {
    name: "details",
    level: "block",
    start: () => -1,
    tokenize(src, _tokens, lexer) {
      const found = findToggle(src);
      if (!found) return undefined;
      return { type: "details", raw: found.raw, summary: found.summary, tokens: lexer.blockTokens(found.inner) };
    },
  },

  parseMarkdown(token, helpers) {
    const title = String(token.summary ?? "");
    const summary = helpers.createNode("detailsSummary", undefined, title ? [helpers.createTextNode(title)] : []);
    const blocks = helpers.parseChildren((token.tokens ?? []).map(asBlock));
    return helpers.createNode("details", undefined, [summary, ...(blocks.length ? blocks : [{ type: "paragraph" }])]);
  },

  renderMarkdown(node, helpers) {
    const [summary, ...blocks] = node.content ?? [];
    return toggleMarkdown(summaryText(summary), helpers.renderChildren(blocks, "\n\n"));
  },
});
