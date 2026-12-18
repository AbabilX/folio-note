import { Mark } from "@tiptap/core";
import { Highlight } from "@tiptap/extension-highlight";
import { colorOpening, findColored } from "./color-markdown";
import { cleanColor, isColorName } from "./color-names";

const colorAttribute = {
  color: {
    default: null,
    parseHTML: (element: HTMLElement) => cleanColor(element.getAttribute("data-color")),
    renderHTML: (attributes: Record<string, unknown>) => (attributes.color ? { "data-color": attributes.color } : {}),
  },
};

const PLAIN_HIGHLIGHT = /^(==)(?!\s)([^=]*[^=\s])(==)/;

export const TextColorMark = Mark.create({
  name: "textColor",

  addAttributes() {
    return colorAttribute;
  },

  parseHTML() {
    return [{ tag: "span[data-color]", getAttrs: (element) => (isColorName(element.getAttribute("data-color")) ? null : false) }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["span", { ...HTMLAttributes, class: "text-color" }, 0];
  },

  markdownTokenizer: {
    name: "textColor",
    level: "inline",
    start: (src) => src.indexOf("<span data-color="),
    tokenize(src, _tokens, lexer) {
      const found = findColored(src, "span");
      return found && { type: "textColor", raw: found.raw, color: found.color, tokens: lexer.inlineTokens(found.text) };
    },
  },

  parseMarkdown(token, helpers) {
    return helpers.applyMark("textColor", helpers.parseInline(token.tokens ?? []), { color: token.color });
  },

  renderMarkdown(node, helpers) {
    const color = cleanColor(node.attrs?.color);
    const inner = helpers.renderChildren(node);
    return color ? `${colorOpening("span", color)}${inner}</span>` : inner;
  },
});

function firstIndex(...indexes: number[]): number {
  const found = indexes.filter((index) => index >= 0);
  return found.length ? Math.min(...found) : -1;
}

export const ColorHighlight = Highlight.extend({
  addAttributes() {
    return colorAttribute;
  },

  markdownTokenizer: {
    name: "highlight",
    level: "inline",
    start: (src) => firstIndex(src.indexOf("=="), src.indexOf("<mark data-color=")),
    tokenize(src, _tokens, lexer) {
      const colored = findColored(src, "mark");
      if (colored) return { type: "highlight", raw: colored.raw, color: colored.color, tokens: lexer.inlineTokens(colored.text) };
      const plain = PLAIN_HIGHLIGHT.exec(src);
      if (!plain) return undefined;
      const text = plain[2].trim();
      return { type: "highlight", raw: plain[0], tokens: lexer.inlineTokens(text) };
    },
  },

  parseMarkdown(token, helpers) {
    const attrs = token.color ? { color: token.color } : undefined;
    return helpers.applyMark("highlight", helpers.parseInline(token.tokens ?? []), attrs);
  },

  renderMarkdown(node, helpers) {
    const color = cleanColor(node.attrs?.color);
    const inner = helpers.renderChildren(node);
    return color ? `${colorOpening("mark", color)}${inner}</mark>` : `==${inner}==`;
  },
});
