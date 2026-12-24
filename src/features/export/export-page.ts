import type { Editor, JSONContent } from "@tiptap/react";
import { useToastStore } from "../../stores/toast-store";
import { documentForExport, pageForExport } from "./database/page-for-export";
import { exportFileName } from "./model/export-file-name";
import { hasAttachmentLinks } from "./model/has-attachment-links";
import { markdownWithTitle } from "./model/markdown-with-title";
import { saveExportBundle } from "./save/save-export-bundle";
import { saveExportFile } from "./save/save-export-file";

export type ExportFormat = "md" | "docx" | "pdf";

function toast(message: string) {
  useToastStore.getState().show(message);
}

async function saveMarkdown(editor: Editor, page: JSONContent, title: string) {
  const markdown = markdownWithTitle(editor.markdown?.serialize(page) ?? "", title);
  if (hasAttachmentLinks(markdown)) {
    const saved = await saveExportBundle(title, markdown);
    if (saved) toast("Exported as Markdown with its files in a zip");
    return;
  }
  const saved = await saveExportFile(new TextEncoder().encode(markdown), exportFileName(title, "md"));
  if (saved) toast("Exported as Markdown");
}

async function docxBytes(page: JSONContent, title: string) {
  const [{ buildDocx }, { loadDocxImages }] = await Promise.all([
    import("./docx/docx-file"),
    import("./docx/load-docx-images"),
  ]);
  return buildDocx(page, title, await loadDocxImages(page));
}

async function saveWord(page: JSONContent, title: string) {
  const saved = await saveExportFile(await docxBytes(page, title), exportFileName(title, "docx"));
  if (saved) toast("Exported as Word document");
}

async function printToPdf(editor: Editor, page: JSONContent, title: string) {
  const { printPage } = await import("./pdf/print-page");
  await printPage(editor, page, title, exportFileName(title, "pdf").replace(/\.pdf$/, ""));
}

export async function exportPage(format: ExportFormat, title: string, editor?: Editor, pageId?: number) {
  if (!editor) return toast("Open the page to export it");
  try {
    if (format === "md") return await saveMarkdown(editor, await pageForExport(editor, pageId), title);
    const page = await documentForExport(editor, pageId);
    if (format === "pdf") await printToPdf(editor, page, title);
    else await saveWord(page, title);
  } catch (error) {
    toast(`Could not export: ${String(error)}`);
  }
}
