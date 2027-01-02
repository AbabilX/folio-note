import type { JSONContent } from "@tiptap/react";
import { BorderStyle, HeadingLevel, Paragraph, TextRun } from "docx";
import { lookOf } from "../../editor/callout-node/callout-looks";
import { attachmentBlock } from "./attachment-block";
import { CODE_FONT } from "./docx-fonts";
import type { BlockContext, DocxBlock } from "./docx-types";
import { inlineRuns, plainText } from "./inline-runs";
import { listBlocks } from "./list-blocks";
import { paragraphStyle } from "./paragraph-style";
import { tableBlock } from "./table-block";
import { widgetBlocks } from "./widget-blocks";

const HEADINGS = [
  HeadingLevel.HEADING_1, HeadingLevel.HEADING_2, HeadingLevel.HEADING_3,
  HeadingLevel.HEADING_4, HeadingLevel.HEADING_5, HeadingLevel.HEADING_6,
];

function textParagraph(node: JSONContent, context: BlockContext, prefix = ""): Paragraph {
  const lead = prefix ? [new TextRun(prefix)] : [];
  return new Paragraph({ ...paragraphStyle(context), children: [...lead, ...inlineRuns(node.content)] });
}

function headingParagraph(node: JSONContent, context: BlockContext): Paragraph {
  const level = Math.min(Math.max(Number(node.attrs?.level) || 1, 1), 6);
  return new Paragraph({ ...paragraphStyle(context), heading: HEADINGS[level - 1], children: inlineRuns(node.content) });
}

function codeBlocks(node: JSONContent, context: BlockContext): DocxBlock[] {
  const widget = node.attrs?.language === "genui" ? widgetBlocks(plainText(node)) : null;
  return widget ? widget.flatMap((block) => blockToDocx(block, context)) : [codeParagraph(node, context)];
}

function codeParagraph(node: JSONContent, context: BlockContext): Paragraph {
  const code = (node.content ?? []).map((child) => child.text ?? "").join("");
  const lines = code.split("\n").map((line, index) => new TextRun({ text: line, break: index ? 1 : 0, font: CODE_FONT }));
  return new Paragraph({ ...paragraphStyle(context), shading: { fill: "F1F1EF" }, children: lines });
}

function toggleBlocks(node: JSONContent, context: BlockContext): DocxBlock[] {
  const [summary, ...body] = node.content ?? [];
  const title = new Paragraph({ ...paragraphStyle(context), children: [new TextRun({ text: plainText(summary ?? {}), bold: true })] });
  return [title, ...body.flatMap((child) => blockToDocx(child, context))];
}

function ruleParagraph(): Paragraph {
  return new Paragraph({ border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: "BBBBBB", space: 1 } } });
}

function fallbackBlocks(node: JSONContent, context: BlockContext): DocxBlock[] {
  const children = node.content ?? [];
  if (children.some((child) => child.type === "text")) return [textParagraph(node, context)];
  if (children.length) return children.flatMap((child) => blockToDocx(child, context));
  return [textParagraph({ content: [node] }, context)];
}

export function blockToDocx(node: JSONContent, context: BlockContext): DocxBlock[] {
  switch (node.type) {
    case "paragraph": return [textParagraph(node, context)];
    case "heading": return [headingParagraph(node, context)];
    case "callout": return [textParagraph(node, context, `${lookOf(node.attrs?.icon).icon} `)];
    case "codeBlock": return codeBlocks(node, context);
    case "mathBlock": return [codeParagraph({ content: [{ type: "text", text: String(node.attrs?.latex ?? "") }] }, context)];
    case "details": return toggleBlocks(node, context);
    case "horizontalRule": return [ruleParagraph()];
    case "blockquote": return (node.content ?? []).flatMap((child) => blockToDocx(child, { ...context, quoted: true }));
    case "bulletList": case "orderedList": case "taskList": return listBlocks(node, context);
    case "table": return tableBlock(node, context);
    case "attachment": return attachmentBlock(node, context);
    default: return fallbackBlocks(node, context);
  }
}
