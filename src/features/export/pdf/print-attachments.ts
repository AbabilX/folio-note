import { fileUrl } from "../../../lib/api-notes";
import { loadAttachment } from "../../../lib/attachment-cache";

function fileLine(name: string): HTMLElement {
  const line = document.createElement("p");
  line.className = "print-file";
  line.textContent = `📎 ${name}`;
  return line;
}

async function imageElement(id: string, name: string): Promise<HTMLElement> {
  try {
    const image = document.createElement("img");
    image.alt = name;
    image.src = fileUrl(await loadAttachment(id));
    await image.decode();
    return image;
  } catch {
    return fileLine(name);
  }
}

async function replaceAttachment(block: HTMLElement) {
  const name = block.dataset.name ?? "file";
  const id = block.dataset.id ?? "";
  const replacement = block.dataset.kind === "image" && id ? await imageElement(id, name) : fileLine(name);
  block.replaceWith(replacement);
}

export function fillAttachments(root: HTMLElement): Promise<void[]> {
  const blocks = [...root.querySelectorAll<HTMLElement>("div[data-attachment]")];
  return Promise.all(blocks.map(replaceAttachment));
}
