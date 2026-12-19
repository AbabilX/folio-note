import type { Options } from "docx-preview";
import { sanitizeDocxNodes, type SanitizedDocx } from "./sanitize-docx";
import { validateDocxBytes } from "./validate-docx";

export const DOCX_CLASS_NAME = "vw-docx";

const DOCX_OPTIONS: Partial<Options> = {
  className: DOCX_CLASS_NAME,
  inWrapper: true,
  hideWrapperOnPrint: false,
  ignoreWidth: false,
  ignoreHeight: false,
  ignoreFonts: true,
  breakPages: true,
  ignoreLastRenderedPageBreak: true,
  experimental: false,
  trimXmlDeclaration: true,
  renderHeaders: true,
  renderFooters: true,
  renderFootnotes: true,
  renderEndnotes: true,
  useBase64URL: true,
  renderChanges: false,
  renderComments: false,
  renderAltChunks: false,
  debug: false,
};

type DocxPreviewModule = typeof import("docx-preview");
let docxPreviewPromise: Promise<DocxPreviewModule> | null = null;

function loadDocxPreview(): Promise<DocxPreviewModule> {
  docxPreviewPromise ??= import("docx-preview");
  return docxPreviewPromise;
}

export interface RenderedDocx extends SanitizedDocx {
  pageCount: number;
  isEmpty: boolean;
}

function countPages(nodes: Node[]): number {
  let pages = 0;
  for (const node of nodes) {
    if (node.nodeType !== 1) continue;
    const element = node as Element;
    if (element.matches(`section.${DOCX_CLASS_NAME}`)) pages += 1;
    pages += element.querySelectorAll(`section.${DOCX_CLASS_NAME}`).length;
  }
  return pages;
}

function hasVisibleContent(nodes: Node[]): boolean {
  for (const node of nodes) {
    if ((node.textContent ?? "").replace(/\u00a0/g, "").trim().length > 0) return true;
    if (node.nodeType === 1 && (node as Element).querySelector("img, svg, table")) return true;
  }
  return false;
}

function friendlyDocxError(error: unknown): Error {
  if (error instanceof Error && error.message) {
    const msg = error.message;
    if (
      msg.includes("empty") ||
      msg.includes("25 MB") ||
      msg.includes("100 MB") ||
      msg.includes("older .doc") ||
      msg.includes("not a valid .docx") ||
      msg.includes("embedded files") ||
      msg.includes("appears damaged") ||
      msg.includes("Word document content") ||
      msg.includes("too large")
    ) {
      return error;
    }
  }
  return new Error("The file may be damaged or use an unsupported Word format.");
}

/** Validates, parses, renders, and sanitizes a .docx buffer into detached DOM nodes. */
export async function renderDocxBytes(bytes: ArrayBuffer): Promise<RenderedDocx> {
  try {
    validateDocxBytes(bytes);
    const { parseAsync, renderDocument } = await loadDocxPreview();
    const parsed = await parseAsync(bytes, DOCX_OPTIONS);
    const rawNodes = await renderDocument(parsed, DOCX_OPTIONS);
    const sanitized = sanitizeDocxNodes(rawNodes);
    return {
      ...sanitized,
      pageCount: countPages(sanitized.bodyNodes),
      isEmpty: !hasVisibleContent(sanitized.bodyNodes),
    };
  } catch (error) {
    throw friendlyDocxError(error);
  }
}
