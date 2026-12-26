import { Extension } from "@tiptap/core";

const FOOTNOTE = /^ {0,3}\[\^[^\]\n]+\]:/;
const BLANK_LINE = /\n[ \t]*(?:\n|$)/;
const LINE_INDENT = /^[ \t]+/gm;

function linesUntilBlank(src: string): string[] {
  const end = src.search(BLANK_LINE);
  return (end === -1 ? src : src.slice(0, end)).split("\n");
}

export const FootnoteText = Extension.create({
  name: "footnoteText",

  markdownTokenizer: {
    name: "footnoteText",
    level: "block",
    start: () => -1,
    tokenize(src, _tokens, lexer) {
      if (!FOOTNOTE.test(src)) return undefined;
      const lines = linesUntilBlank(src);
      const [note] = lexer.blockTokens(`\\${lines.join("\n").replace(LINE_INDENT, "")}`);
      const used = note?.raw?.trimEnd().split("\n").length;
      if (!used) return undefined;
      return { ...note, type: "paragraph", raw: lines.slice(0, used).join("\n") };
    },
  },
});
