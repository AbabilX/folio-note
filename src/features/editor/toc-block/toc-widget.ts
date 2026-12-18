import type { EditorView } from "@tiptap/pm/view";
import { indentStep, readHeadings, type OutlineHeading } from "../page-outline/outline-headings";

function scrollToHeadingAt(view: EditorView, index: number) {
  const heading = readHeadings(view.state.doc)[index];
  const element = heading ? view.nodeDOM(heading.position) : null;
  if (element instanceof HTMLElement) element.scrollIntoView({ block: "start", behavior: "smooth" });
}

function removeMarker(view: EditorView, getPos: () => number | undefined) {
  const position = getPos();
  const marker = position === undefined ? null : view.state.doc.nodeAt(position);
  if (position === undefined || !marker || !view.editable) return;
  view.dispatch(view.state.tr.delete(position, position + marker.nodeSize));
  view.focus();
}

function headerRow(view: EditorView, getPos: () => number | undefined): HTMLElement {
  const row = document.createElement("div");
  row.className = "toc-block-header";
  const title = document.createElement("span");
  title.textContent = "Contents";
  row.append(title);
  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "toc-block-remove";
  remove.textContent = "Remove";
  remove.addEventListener("click", () => removeMarker(view, getPos));
  row.append(remove);
  return row;
}

function headingLink(view: EditorView, heading: OutlineHeading, index: number, levels: number[]): HTMLElement {
  const link = document.createElement("button");
  link.type = "button";
  link.className = `toc-link toc-link-level-${heading.level}`;
  link.style.paddingLeft = `${8 + indentStep(heading.level, levels) * 16}px`;
  link.textContent = heading.text;
  link.addEventListener("click", () => scrollToHeadingAt(view, index));
  return link;
}

export function buildTocWidget(view: EditorView, getPos: () => number | undefined, headings: OutlineHeading[]): HTMLElement {
  const block = document.createElement("nav");
  block.className = "toc-block";
  block.contentEditable = "false";
  block.setAttribute("aria-label", "Table of contents");
  block.append(headerRow(view, getPos));
  if (headings.length === 0) {
    const empty = document.createElement("p");
    empty.className = "toc-block-empty";
    empty.textContent = "Add headings to fill the table of contents.";
    block.append(empty);
  }
  const levels = headings.map((heading) => heading.level);
  headings.forEach((heading, index) => block.append(headingLink(view, heading, index, levels)));
  return block;
}
