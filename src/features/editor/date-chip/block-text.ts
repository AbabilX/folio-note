import type { Node as ProseMirrorNode } from "@tiptap/pm/model";

function isPlainText(node: ProseMirrorNode): boolean {
  return node.isText && !node.marks.some((mark) => mark.type.name === "code" || mark.type.name === "link");
}

export function searchableText(block: ProseMirrorNode): string {
  let text = "";
  block.forEach((child) => {
    if (isPlainText(child)) text += child.text;
    else if (child.isText) text += "x".repeat(child.nodeSize);
    else text += "\n".repeat(child.nodeSize);
  });
  return text;
}
