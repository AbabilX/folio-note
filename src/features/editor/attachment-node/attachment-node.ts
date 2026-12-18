import { mergeAttributes, Node, ReactNodeViewRenderer } from "@tiptap/react";
import { AttachmentView } from "./attachment-view";

function dataAttribute(name: string, parse: (value: string) => unknown = (value) => value) {
  return {
    default: null,
    parseHTML: (element: HTMLElement) => parse(element.getAttribute(`data-${name}`) ?? ""),
    renderHTML: (attributes: Record<string, unknown>) => ({ [`data-${name}`]: attributes[name] }),
  };
}

export const AttachmentNode = Node.create({
  name: "attachment",
  group: "block",
  atom: true,
  draggable: true,
  selectable: true,

  addAttributes() {
    return {
      id: dataAttribute("id"),
      name: dataAttribute("name"),
      kind: dataAttribute("kind"),
      mime: dataAttribute("mime"),
      size: dataAttribute("size", Number),
    };
  },

  parseHTML() {
    return [{ tag: "div[data-attachment]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["div", mergeAttributes(HTMLAttributes, { "data-attachment": "" })];
  },

  renderMarkdown(node) {
    const name = String(node.attrs?.name ?? "file").replace(/[[\]]/g, "");
    return `[📎 ${name}](attachment:${node.attrs?.id ?? ""})`;
  },

  addNodeView() {
    return ReactNodeViewRenderer(AttachmentView);
  },
});
