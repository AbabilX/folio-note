import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { getSchema, type JSONContent } from "@tiptap/core";
import { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { MarkdownManager } from "@tiptap/markdown";
import StarterKit from "@tiptap/starter-kit";
import { TaskList } from "@tiptap/extension-task-list";
import { TaskItem } from "@tiptap/extension-task-item";
import { TableKit } from "@tiptap/extension-table";
import { Node } from "@tiptap/core";
import { cleanCaption, readAttachmentHref } from "../../../src/features/editor/attachment-node/attachment-markdown";
import { ColumnNode, ColumnsNode, FolioDocument } from "../../../src/features/editor/columns/columns-schema";
import { MathBlockNode, MathInlineNode } from "../../../src/features/editor/math/math-schema";
import { CellBackground } from "../../../src/features/editor/table/cell-style";
import { ColorHighlight, TextColorMark } from "../../../src/features/editor/text-color/color-marks";
import { ToggleNode, ToggleSummaryNode } from "../../../src/features/editor/toggle-block/toggle-schema";

const AttachmentNode = Node.create({
  name: "attachment",
  group: "block",
  atom: true,
  addAttributes() {
    const names = ["id", "name", "kind", "mime", "size", "width", "align", "caption"];
    return Object.fromEntries(names.map((name) => [name, { default: null }]));
  },
});

const CalloutNode = Node.create({ name: "callout", group: "block", content: "inline*", defining: true });

const knownAttachments: Record<string, JSONContent["attrs"]> = {
  abc123: { id: "abc123", name: "report.pdf", kind: "pdf", mime: "application/pdf", size: 2048 },
  img456: { id: "img456", name: "photo.png", kind: "image", mime: "image/png", size: 4096 },
};

const extensions = [
  StarterKit.configure({ document: false, link: { openOnClick: false, autolink: true } }),
  FolioDocument,
  TaskList,
  TaskItem.configure({ nested: true }),
  TableKit.configure({ table: { resizable: false } }),
  CellBackground,
  ColorHighlight,
  TextColorMark,
  AttachmentNode,
  CalloutNode,
  ToggleNode,
  ToggleSummaryNode,
  MathInlineNode,
  MathBlockNode,
  ColumnsNode,
  ColumnNode,
];

const manager = new MarkdownManager({ extensions });
const schema = getSchema(extensions);

function attachmentFromParagraph(node: JSONContent): JSONContent | null {
  const parts = node.content ?? [];
  if (parts.length === 0) return null;
  const links = parts.map((part) => part.marks?.find((mark) => mark.type === "link")?.attrs);
  const href = links[0]?.href;
  if (typeof href !== "string" || links.some((other) => other?.href !== href)) return null;
  const link = readAttachmentHref(href);
  const info = link && knownAttachments[link.id];
  if (!link || !info) return null;
  return { type: "attachment", attrs: { ...info, width: link.width, align: link.align, caption: cleanCaption(links[0]?.title) } };
}

function calloutFromBlockquote(node: JSONContent): JSONContent[] | null {
  const [first, ...rest] = node.content ?? [];
  const firstText = first?.content?.[0];
  if (first?.type !== "paragraph" || firstText?.type !== "text") return null;
  if (!firstText.text?.startsWith("💡 ")) return null;
  const text = firstText.text.slice("💡 ".length);
  const inline = text ? [{ ...firstText, text }, ...(first.content ?? []).slice(1)] : (first.content ?? []).slice(1);
  const callout: JSONContent = inline.length ? { type: "callout", content: inline } : { type: "callout" };
  return rest.length ? [callout, { type: "blockquote", content: rest }] : [callout];
}

function applyFolioConventions(nodes: JSONContent[]): JSONContent[] {
  return nodes.flatMap((node) => {
    if (node.type === "paragraph") return [attachmentFromParagraph(node) ?? node];
    const children = node.content ? { ...node, content: applyFolioConventions(node.content) } : node;
    if (node.type === "blockquote") return calloutFromBlockquote(children) ?? [children];
    return [children];
  });
}

function markdownToDoc(markdown: string): JSONContent {
  const parsed = manager.parse(markdown);
  const content = applyFolioConventions(parsed.content ?? []);
  if (content.length === 0) return schema.topNodeType.createAndFill()!.toJSON();
  return ProseMirrorNode.fromJSON(schema, { type: "doc", content }).toJSON();
}

const folder = import.meta.dir;
for (const file of readdirSync(folder).filter((name) => name.endsWith(".md"))) {
  const markdown = readFileSync(join(folder, file), "utf8");
  const doc = markdownToDoc(markdown);
  writeFileSync(join(folder, file.replace(/\.md$/, ".json")), `${JSON.stringify(doc, null, 2)}\n`);
}
