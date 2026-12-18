import type { SDKUserMessage } from "@anthropic-ai/claude-agent-sdk";
import type { Attachment } from "./types";

export type ContentBlockParam = Exclude<SDKUserMessage["message"]["content"], string>[number];

const IMAGE_TYPES = ["image/png", "image/jpeg", "image/gif", "image/webp"] as const;
type ImageType = (typeof IMAGE_TYPES)[number];

function isImageType(value: string): value is ImageType {
  return (IMAGE_TYPES as readonly string[]).includes(value);
}

function attachmentBlock(item: Attachment): ContentBlockParam | null {
  if (item.kind === "image" && isImageType(item.media_type)) {
    return { type: "image", source: { type: "base64", media_type: item.media_type, data: item.data } };
  }
  if (item.kind === "pdf" && item.media_type === "application/pdf") {
    return { type: "document", source: { type: "base64", media_type: "application/pdf", data: item.data }, title: item.name };
  }
  if (item.kind === "text") return { type: "text", text: `<pasted_text>\n${item.data}\n</pasted_text>` };
  return null;
}

export function promptContent(text: string, attachments: Attachment[]): ContentBlockParam[] {
  const blocks = attachments.map(attachmentBlock).filter((block): block is ContentBlockParam => block !== null);
  return [...blocks, { type: "text", text }];
}
