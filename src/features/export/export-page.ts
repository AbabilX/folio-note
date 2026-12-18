import type { Editor } from "@tiptap/react";
import { useToastStore } from "../../stores/toast-store";
import { exportFileName } from "./model/export-file-name";
import { markdownWithTitle } from "./model/markdown-with-title";
import { saveExportFile } from "./save/save-export-file";

export type ExportFormat = "md" | "docx" | "pdf";

function toast(message: string) {
  useToastStore.getState().show(message);
}

function markdownBytes(editor: Editor, title: string) {
  return new TextEncoder().encode(markdownWithTitle(editor.getMarkdown(), title));
}

async function docxBytes(editor: Editor, title: string) {
  const [{ buildDocx }, { loadDocxImages }] = await Promise.all([
    import("./docx/docx-file"),
    import("./docx/load-docx-images"),
  ]);
  const page = editor.getJSON();
  return buildDocx(page, title, await loadDocxImages(page));
}

async function saveFile(editor: Editor, title: string, format: "md" | "docx") {
  const bytes = format === "md" ? markdownBytes(editor, title) : await docxBytes(editor, title);
  const saved = await saveExportFile(bytes, exportFileName(title, format));
  if (saved) toast(format === "md" ? "Exported as Markdown" : "Exported as Word document");
}

async function printToPdf(editor: Editor, title: string) {
  const { printPage } = await import("./pdf/print-page");
  await printPage(editor, title, exportFileName(title, "pdf").replace(/\.pdf$/, ""));
}

export async function exportPage(format: ExportFormat, title: string, editor?: Editor) {
  if (!editor) return toast("Open the page to export it");
  try {
    if (format === "pdf") await printToPdf(editor, title);
    else await saveFile(editor, title, format);
  } catch (error) {
    toast(`Could not export: ${String(error)}`);
  }
}
