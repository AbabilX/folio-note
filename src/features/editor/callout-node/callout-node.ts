import { mergeAttributes, Node } from "@tiptap/react";

export const CalloutNode = Node.create({
  name: "callout",
  group: "block",
  content: "inline*",
  defining: true,

  parseHTML() {
    return [{ tag: "div[data-callout]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["div", mergeAttributes(HTMLAttributes, { "data-callout": "", class: "callout" }), 0];
  },

  renderMarkdown(node, helpers) {
    return `> 💡 ${helpers.renderChildren(node.content ?? [])}`;
  },
});
