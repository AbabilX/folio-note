import { mergeAttributes, Node, ReactNodeViewRenderer } from "@tiptap/react";
import { attachmentMarkdown, cleanCaption, validAlign, validWidth } from "./attachment-markdown";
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
      width: dataAttribute("width", (value) => validWidth(Number(value))),
      align: dataAttribute("align", validAlign),
      caption: dataAttribute("caption", cleanCaption),
    };
  },

  parseHTML() {
    return [{ tag: "div[data-attachment]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["div", mergeAttributes(HTMLAttributes, { "data-attachment": "" })];
  },

  renderMarkdown(node) {
    const attrs = node.attrs ?? {};
    return attachmentMarkdown({
      id: String(attrs.id ?? ""),
      name: String(attrs.name ?? "file"),
      width: attrs.width ?? null,
      align: attrs.align ?? null,
      caption: attrs.caption ?? null,
    });
  },

  addNodeView() {
    return ReactNodeViewRenderer(AttachmentView);
  },
});
