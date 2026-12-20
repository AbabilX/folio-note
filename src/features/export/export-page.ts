import type { Editor } from "@tiptap/react";
import { useToastStore } from "../../stores/toast-store";
import { exportFileName } from "./model/export-file-name";
import { hasAttachmentLinks } from "./model/has-attachment-links";
import { markdownWithTitle } from "./model/markdown-with-title";
import { saveExportBundle } from "./save/save-export-bundle";
import { saveExportFile } from "./save/save-export-file";

export type ExportFormat = "md" | "docx" | "pdf";

function toast(message: string) {
  useToastStore.getState().show(message);
}

async function saveMarkdown(editor: Editor, title: string) {
  const markdown = markdownWithTitle(editor.getMarkdown(), title);
  if (hasAttachmentLinks(markdown)) {
    const saved = await saveExportBundle(title, markdown);
    if (saved) toast("Exported as Markdown with its files in a zip");
    return;
  }
  const saved = await saveExportFile(new TextEncoder().encode(markdown), exportFileName(title, "md"));
  if (saved) toast("Exported as Markdown");
}

async function docxBytes(editor: Editor, title: string) {
  const [{ buildDocx }, { loadDocxImages }] = await Promise.all([
    import("./docx/docx-file"),
    import("./docx/load-docx-images"),
  ]);
  const page = editor.getJSON();
  return buildDocx(page, title, await loadDocxImages(page));
}

async function saveWord(editor: Editor, title: string) {
  const saved = await saveExportFile(await docxBytes(editor, title), exportFileName(title, "docx"));
  if (saved) toast("Exported as Word document");
}

async function printToPdf(editor: Editor, title: string) {
  const { printPage } = await import("./pdf/print-page");
  await printPage(editor, title, exportFileName(title, "pdf").replace(/\.pdf$/, ""));
}

export async function exportPage(format: ExportFormat, title: string, editor?: Editor) {
  if (!editor) return toast("Open the page to export it");
  try {
    if (format === "pdf") await printToPdf(editor, title);
    else if (format === "md") await saveMarkdown(editor, title);
    else await saveWord(editor, title);
  } catch (error) {
    toast(`Could not export: ${String(error)}`);
  }
}
