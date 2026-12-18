import { Note01Icon } from "@hugeicons/core-free-icons";
import type { IconSvgElement } from "@hugeicons/react";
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

function chipIcon(label: MentionLabel): Element {
  const shape = iconFromValue(label.icon, Note01Icon);
  if ("icon" in shape) return iconSvg(shape.icon, shape.color);
  const emoji = document.createElement("span");
  emoji.textContent = shape.emoji;
  return emoji;
}

export function createMentionChip(pageId: number, label: MentionLabel): HTMLElement {
  const chip = document.createElement("span");
  chip.className = label.missing ? "page-mention page-mention-missing" : "page-mention";
  chip.contentEditable = "false";
  chip.dataset.mentionPageId = String(pageId);
  chip.title = label.missing ? "This page was deleted" : `Open ${label.title}`;
  const icon = chipIcon(label);
  icon.classList.add("page-mention-icon");
  const title = document.createElement("span");
  title.className = "page-mention-title";
  title.textContent = label.title;
  chip.append(icon, title);
  return chip;
}
