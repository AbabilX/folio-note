import { invoke } from "@tauri-apps/api/core";
import { linkCardInfo } from "./link-card-info";

export function openExternalLink(href: string): boolean {
  const info = linkCardInfo(href, "");
  if (!info) return false;
  invoke("open_web_link", { link: info.href }).catch(() => undefined);
  return true;
}
