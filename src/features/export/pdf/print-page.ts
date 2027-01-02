import { getHTMLFromFragment, type Editor, type JSONContent } from "@tiptap/react";
import { renderMathIn } from "../../editor/math/render-latex";
import { fillAttachments } from "./print-attachments";
import { drawWidgets } from "./print-genui";
import { drawDiagrams } from "./print-diagrams";
import { liftHeaderRows, shrinkWideTables } from "./print-tables";
import "./print.css";
import "./print-blocks.css";

const PRINT_ROOT_ID = "folio-print-root";

let restoreTitle: string | null = null;

function removePrintView() {
  document.getElementById(PRINT_ROOT_ID)?.remove();
  if (restoreTitle !== null) document.title = restoreTitle;
  restoreTitle = null;
}

function buildPrintView(editor: Editor, page: JSONContent, title: string, cover: Node | null): HTMLElement {
  const root = document.createElement("article");
  root.id = PRINT_ROOT_ID;
  const heading = document.createElement("h1");
  heading.className = "print-title";
  heading.textContent = title;
  const body = document.createElement("div");
  body.className = "print-body";
  body.innerHTML = getHTMLFromFragment(editor.schema.nodeFromJSON(page).content, editor.schema);
  body.querySelectorAll("input").forEach((input) => input.setAttribute("disabled", ""));
  liftHeaderRows(body);
  drawWidgets(body);
  shrinkWideTables(body);
  root.append(heading, body);
  if (cover) root.prepend(cover);
  return root;
}

function cleanUpAfterNextInteraction() {
  const cleanUp = () => {
    removePrintView();
    window.removeEventListener("pointerdown", cleanUp, true);
    window.removeEventListener("keydown", cleanUp, true);
  };
  window.addEventListener("pointerdown", cleanUp, true);
  window.addEventListener("keydown", cleanUp, true);
}

/** Adds the page to the body the way it looks on paper, pictures and all. */
export async function drawForPaper(editor: Editor, page: JSONContent, title: string, cover: Node | null) {
  removePrintView();
  const root = buildPrintView(editor, page, title.trim() || "Untitled", cover);
  document.body.append(root);
  await Promise.all([fillAttachments(root), renderMathIn(root), drawDiagrams(root)]);
}

export async function printPage(editor: Editor, page: JSONContent, title: string, fileName: string) {
  const shownCover = editor.view.dom.closest(".page-editor")?.querySelector(".page-cover-art");
  await drawForPaper(editor, page, title, shownCover?.cloneNode(true) ?? null);
  restoreTitle = document.title;
  document.title = fileName;
  await window.print();
  cleanUpAfterNextInteraction();
}
