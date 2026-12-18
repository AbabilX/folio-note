import { fileUrl } from "../../../lib/api-notes";
import { loadAttachment } from "../../../lib/attachment-cache";
import { cleanCaption, validAlign, validWidth } from "../../editor/attachment-node/attachment-markdown";

function fileLine(name: string): HTMLElement {
  const line = document.createElement("p");
  line.className = "print-file";
  line.textContent = `📎 ${name}`;
  return line;
}

function figureFor(image: HTMLImageElement, block: HTMLElement): HTMLElement {
  const figure = document.createElement("figure");
  figure.className = `print-figure print-align-${validAlign(block.dataset.align) ?? "left"}`;
  const width = validWidth(Number(block.dataset.width));
  if (width) figure.style.width = `${width}px`;
  figure.append(image);
  const caption = cleanCaption(block.dataset.caption);
  if (caption) {
    const captionLine = document.createElement("figcaption");
    captionLine.textContent = caption;
    figure.append(captionLine);
  }
  return figure;
}

async function imageElement(id: string, name: string, block: HTMLElement): Promise<HTMLElement> {
  try {
    const image = document.createElement("img");
    image.alt = name;
    image.src = fileUrl(await loadAttachment(id));
    await image.decode();
    return figureFor(image, block);
  } catch {
    return fileLine(name);
  }
}

async function replaceAttachment(block: HTMLElement) {
  const name = block.dataset.name ?? "file";
  const id = block.dataset.id ?? "";
  const replacement = block.dataset.kind === "image" && id ? await imageElement(id, name, block) : fileLine(name);
  block.replaceWith(replacement);
}

export function fillAttachments(root: HTMLElement): Promise<void[]> {
  const blocks = [...root.querySelectorAll<HTMLElement>("div[data-attachment]")];
  return Promise.all(blocks.map(replaceAttachment));
}
