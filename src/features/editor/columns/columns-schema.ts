import { Node, type JSONContent } from "@tiptap/core";
import { columnsMarkdown, findColumns } from "./columns-markdown";

export const FolioDocument = Node.create({
  name: "doc",
  topNode: true,
  content: "(block | columns)+",
  renderMarkdown: (node, helpers) => (node.content ? helpers.renderChildren(node.content, "\n\n") : ""),
});

export const ColumnNode = Node.create({
  name: "column",
  content: "block+",
  isolating: true,
  defining: true,

  parseHTML() {
    return [{ tag: "div[data-column]" }];
  },

  renderHTML() {
    return ["div", { "data-column": "", class: "column-cell" }, 0];
  },
});

export const ColumnsNode = Node.create({
  name: "columns",
  content: "column{2,3}",
  isolating: true,
  defining: true,

  parseHTML() {
    return [{ tag: "div[data-columns]" }];
  },

  renderHTML({ node }) {
    return ["div", { "data-columns": node.childCount, class: "column-layout" }, 0];
  },

  markdownTokenizer: {
    name: "columns",
    level: "block",
    start: () => -1,
    tokenize(src, _tokens, lexer) {
      const found = findColumns(src);
      if (!found) return undefined;
      return { type: "columns", raw: found.raw, columns: found.columns.map((body) => lexer.blockTokens(body)) };
    },
  },

  parseMarkdown(token, helpers) {
    const columns = (token.columns as JSONContent[][]).map((tokens) => {
      const blocks = helpers.parseChildren(tokens);
      return helpers.createNode("column", undefined, blocks.length ? blocks : [{ type: "paragraph" }]);
    });
    return helpers.createNode("columns", undefined, columns);
  },

  renderMarkdown(node, helpers) {
    const bodies = (node.content ?? []).map((column: JSONContent) => helpers.renderChildren(column.content ?? [], "\n\n"));
    return columnsMarkdown(bodies);
  },
});
