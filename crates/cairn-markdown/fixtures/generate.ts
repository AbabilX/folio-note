import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { getSchema, type JSONContent } from "@tiptap/core";
import { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { MarkdownManager } from "@tiptap/markdown";
import StarterKit from "@tiptap/starter-kit";
import { TaskList } from "@tiptap/extension-task-list";
import { TaskItem } from "@tiptap/extension-task-item";
import { TableKit } from "@tiptap/extension-table";
import { Highlight } from "@tiptap/extension-highlight";
import { Node } from "@tiptap/core";

const AttachmentNode = Node.create({
  name: "attachment",
  group: "block",
  atom: true,
  addAttributes() {
    return { id: { default: null }, name: { default: null }, kind: { default: null }, mime: { default: null }, size: { default: null } };
  },
});

const CalloutNode = Node.create({ name: "callout", group: "block", content: "inline*", defining: true });

const knownAttachments: Record<string, JSONContent["attrs"]> = {
  abc123: { id: "abc123", name: "report.pdf", kind: "pdf", mime: "application/pdf", size: 2048 },
};

const extensions = [
  StarterKit.configure({ link: { openOnClick: false, autolink: true } }),
  TaskList,
  TaskItem.configure({ nested: true }),
  TableKit.configure({ table: { resizable: false } }),
  Highlight,
  AttachmentNode,
  CalloutNode,
];

const manager = new MarkdownManager({ extensions });
const schema = getSchema(extensions);

function attachmentFromParagraph(node: JSONContent): JSONContent | null {
  const parts = node.content ?? [];
  if (parts.length === 0) return null;
  const hrefs = parts.map((part) => part.marks?.find((mark) => mark.type === "link")?.attrs?.href);
  const href = hrefs[0];
  if (typeof href !== "string" || !href.startsWith("attachment:")) return null;
  if (hrefs.some((other) => other !== href)) return null;
  const info = knownAttachments[href.slice("attachment:".length)];
  return info ? { type: "attachment", attrs: info } : null;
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

function applyCairnConventions(nodes: JSONContent[]): JSONContent[] {
  return nodes.flatMap((node) => {
    if (node.type === "paragraph") return [attachmentFromParagraph(node) ?? node];
    const children = node.content ? { ...node, content: applyCairnConventions(node.content) } : node;
    if (node.type === "blockquote") return calloutFromBlockquote(children) ?? [children];
    return [children];
  });
}

function markdownToDoc(markdown: string): JSONContent {
  const parsed = manager.parse(markdown);
  const content = applyCairnConventions(parsed.content ?? []);
  if (content.length === 0) return schema.topNodeType.createAndFill()!.toJSON();
  return ProseMirrorNode.fromJSON(schema, { type: "doc", content }).toJSON();
}

const folder = import.meta.dir;
for (const file of readdirSync(folder).filter((name) => name.endsWith(".md"))) {
  const markdown = readFileSync(join(folder, file), "utf8");
  const doc = markdownToDoc(markdown);
  writeFileSync(join(folder, file.replace(/\.md$/, ".json")), `${JSON.stringify(doc, null, 2)}\n`);
}
