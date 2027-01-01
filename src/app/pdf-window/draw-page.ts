import { Editor } from "@tiptap/react";
import { useDatabaseIdsStore } from "../../features/database/store";
import { buildExtensions } from "../../features/editor/editor-extensions";
import { replaceContentOutsideHistory } from "../../features/editor/hooks/load-content";
import { documentForExport } from "../../features/export/database/page-for-export";
import { coverForPaper } from "../../features/export/pdf/print-cover";
import { drawForPaper } from "../../features/export/pdf/print-page";
import { parseLayout } from "../../features/page-menu/model/page-layout";
import { notes } from "../../lib/api-notes";
import { pdfApi } from "./pdf-api";

/** Draws the asked page for paper, the same way as "Export as PDF". */
async function drawPage() {
  const node = await pdfApi.page();
  const [page] = await Promise.all([notes.getPage(node.id), useDatabaseIdsStore.getState().load()]);
  const editor = new Editor({ element: document.createElement("div"), extensions: buildExtensions(() => {}), editable: false });
  try {
    replaceContentOutsideHistory(editor, page.content);
    const cover = await coverForPaper(parseLayout(node.layout).cover);
    await drawForPaper(editor, await documentForExport(editor, node.id), page.title, cover);
    await document.fonts.ready;
  } finally {
    editor.destroy();
  }
}

let started = false;

export async function drawPageOnce() {
  if (started) return;
  started = true;
  try {
    await drawPage();
    await pdfApi.drawn();
  } catch (error) {
    await pdfApi.drawn(`the page could not be drawn (${String(error)})`);
  }
}
