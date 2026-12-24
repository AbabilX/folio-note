import { Note01Icon, LayoutTable01Icon } from "@hugeicons/core-free-icons";
import type { IconSvgElement } from "@hugeicons/react";
import { fileUrl } from "../../../lib/api-notes";
import { loadAttachment } from "../../../lib/attachment-cache";
import { iconFromValue } from "../../node-icon";
import type { MentionLabel } from "./mention-label";

const SVG_NAMESPACE = "http://www.w3.org/2000/svg";

function kebabCase(name: string): string {
  return name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
}

function iconSvg(iconData: IconSvgElement, color?: string): SVGSVGElement {
  const svg = document.createElementNS(SVG_NAMESPACE, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", "14");
  svg.setAttribute("height", "14");
  svg.setAttribute("fill", "none");
  if (color) svg.style.color = color;
  for (const [tag, attributes] of iconData as unknown as [string, Record<string, string>][]) {
    const shape = document.createElementNS(SVG_NAMESPACE, tag);
    for (const [name, value] of Object.entries(attributes)) {
      if (name !== "key") shape.setAttribute(kebabCase(name), value);
    }
    svg.appendChild(shape);
  }
  return svg;
}

function imageChipIcon(imageId: string, fallback: IconSvgElement): Element {
  const holder = document.createElement("span");
  holder.style.display = "inline-flex";
  holder.append(iconSvg(fallback));
  loadAttachment(imageId)
    .then((attachment) => {
      if (attachment.kind !== "image") return;
      const image = document.createElement("img");
      image.className = "node-icon-image";
      image.alt = "";
      image.width = 14;
      image.height = 14;
      image.onload = () => holder.replaceChildren(image);
      image.src = fileUrl(attachment);
    })
    .catch(() => undefined);
  return holder;
}

function chipIcon(label: MentionLabel, isDatabase: boolean): Element {
  const shape = iconFromValue(label.icon, isDatabase ? LayoutTable01Icon : Note01Icon);
  if ("imageId" in shape) return imageChipIcon(shape.imageId, shape.fallback);
  if ("icon" in shape) return iconSvg(shape.icon, shape.color);
  const emoji = document.createElement("span");
  emoji.textContent = shape.emoji;
  return emoji;
}

export function createMentionChip(pageId: number, label: MentionLabel, isDatabase = false): HTMLElement {
  const chip = document.createElement("span");
  chip.className = label.missing ? "page-mention page-mention-missing" : "page-mention";
  chip.contentEditable = "false";
  chip.dataset.mentionPageId = String(pageId);
  if (label.missing) chip.title = "This page was deleted";
  else chip.setAttribute("aria-label", `Open ${label.title}`);
  const icon = chipIcon(label, isDatabase);
  icon.classList.add("page-mention-icon");
  const title = document.createElement("span");
  title.className = "page-mention-title";
  title.textContent = label.title;
  chip.append(icon, title);
  return chip;
}
