import { Node } from "@tiptap/core";
import { blockMathMarkdown, findBlockMath, findInlineMath, inlineMathMarkdown } from "./math-markdown";

const latexAttribute = {
  latex: {
    default: "",
    parseHTML: (element: HTMLElement) => element.getAttribute("data-latex") ?? "",
    renderHTML: (attributes: Record<string, unknown>) => ({ "data-latex": attributes.latex }),
  },
};

export const MathInlineNode = Node.create({
  name: "mathInline",
  group: "inline",
  inline: true,
  atom: true,
  selectable: true,

  addAttributes() {
    return latexAttribute;
  },

  parseHTML() {
    return [{ tag: "span[data-math-inline]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["span", { ...HTMLAttributes, "data-math-inline": "" }];
  },

  markdownTokenizer: {
    name: "mathInline",
    level: "inline",
    start: (src) => src.indexOf("$"),
    tokenize(src) {
      const found = findInlineMath(src);
      return found && { type: "mathInline", raw: found.raw, latex: found.latex };
    },
  },

  parseMarkdown(token, helpers) {
    return helpers.createNode("mathInline", { latex: String(token.latex ?? "") });
  },

  renderMarkdown(node) {
    return inlineMathMarkdown(String(node.attrs?.latex ?? ""));
  },
});

export const MathBlockNode = Node.create({
  name: "mathBlock",
  group: "block",
  atom: true,
  selectable: true,

  addAttributes() {
    return latexAttribute;
  },

  parseHTML() {
    return [{ tag: "div[data-math-block]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["div", { ...HTMLAttributes, "data-math-block": "" }];
  },

  markdownTokenizer: {
    name: "mathBlock",
    level: "block",
    start: () => -1,
    tokenize(src) {
      const found = findBlockMath(src);
      return found && { type: "mathBlock", raw: found.raw, latex: found.latex };
    },
  },

  parseMarkdown(token, helpers) {
    return helpers.createNode("mathBlock", { latex: String(token.latex ?? "") });
  },

  renderMarkdown(node) {
    return blockMathMarkdown(String(node.attrs?.latex ?? ""));
  },
});
