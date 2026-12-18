import { ArrowUpRight01Icon, Globe02Icon } from "@hugeicons/core-free-icons";
import { iconSvg } from "./link-card-icon";
import type { LinkCardInfo } from "./link-card-info";

function textSpan(className: string, text: string): HTMLSpanElement {
  const span = document.createElement("span");
  span.className = className;
  span.textContent = text;
  return span;
}

export function createLinkCard(info: LinkCardInfo): HTMLElement {
  const card = document.createElement("span");
  card.className = "link-card";
  card.contentEditable = "false";
  card.dataset.linkCardHref = info.href;
  card.title = info.href;
  card.setAttribute("role", "link");
  const globe = iconSvg(Globe02Icon, 18);
  globe.classList.add("link-card-globe");
  const text = document.createElement("span");
  text.className = "link-card-text";
  text.dir = "auto";
  text.append(textSpan("link-card-title", info.title), textSpan("link-card-domain", info.domain));
  const arrow = iconSvg(ArrowUpRight01Icon, 16);
  arrow.classList.add("link-card-arrow");
  card.append(globe, text, arrow);
  return card;
}
