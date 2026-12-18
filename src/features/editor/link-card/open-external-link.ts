import { linkCardInfo } from "./link-card-info";

export function openExternalLink(href: string): boolean {
  const info = linkCardInfo(href, "");
  if (!info) return false;
  window.open(info.href, "_blank", "noopener,noreferrer");
  return true;
}
