import type { JSONContent } from "@tiptap/react";
import { ExternalHyperlink, TextRun, type IRunOptions, type ParagraphChild } from "docx";
import { highlightName, textColorHex } from "./docx-colors";
import { CODE_FONT } from "./docx-fonts";

const WEB_LINK = /^(https?:|mailto:)/i;

type Mark = NonNullable<JSONContent["marks"]>[number];

function hasMark(marks: Mark[], type: string) {
  return marks.some((mark) => mark.type === type);
}

function markColor(marks: Mark[], type: string): unknown {
  return marks.find((mark) => mark.type === type)?.attrs?.color;
}

function runOptions(marks: Mark[]): IRunOptions {
  const isCode = hasMark(marks, "code");
  return {
    bold: hasMark(marks, "bold") || undefined,
    italics: hasMark(marks, "italic") || undefined,
    strike: hasMark(marks, "strike") || undefined,
    underline: hasMark(marks, "underline") ? {} : undefined,
    highlight: hasMark(marks, "highlight") ? highlightName(markColor(marks, "highlight")) : undefined,
    color: textColorHex(markColor(marks, "textColor")),
    font: isCode ? CODE_FONT : undefined,
    shading: isCode ? { fill: "F1F1EF" } : undefined,
  };
}

function webLink(marks: Mark[]): string | null {
  const href = marks.find((mark) => mark.type === "link")?.attrs?.href;
  return typeof href === "string" && WEB_LINK.test(href) ? href : null;
}

export function plainText(node: JSONContent): string {
  if (node.text) return node.text;
  const label = node.attrs?.label ?? node.attrs?.title ?? node.attrs?.name;
  if (typeof label === "string") return label;
  return (node.content ?? []).map(plainText).join("");
}

function textNodeRun(node: JSONContent): ParagraphChild {
  const marks = node.marks ?? [];
  const link = webLink(marks);
  if (!link) return new TextRun({ ...runOptions(marks), text: node.text ?? "" });
  const linkRun = new TextRun({ ...runOptions(marks), text: node.text ?? "", style: "Hyperlink" });
  return new ExternalHyperlink({ link, children: [linkRun] });
}

export function inlineRuns(nodes: JSONContent[] = []): ParagraphChild[] {
  return nodes.map((node) => {
    if (node.type === "text") return textNodeRun(node);
    if (node.type === "hardBreak") return new TextRun({ break: 1 });
    if (node.type === "mathInline") return new TextRun({ text: String(node.attrs?.latex ?? ""), font: CODE_FONT });
    return new TextRun(plainText(node));
  });
}
