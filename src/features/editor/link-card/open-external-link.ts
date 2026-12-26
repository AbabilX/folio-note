import { invoke } from "@tauri-apps/api/core";
import { useToastStore } from "../../../stores/toast-store";
import { mailLink } from "./mail-link";
import { webAddress } from "./web-address";

export function openExternalLink(href: string): boolean {
  const link = webAddress(href) ?? mailLink(href);
  if (!link) return false;
  invoke("open_web_link", { link }).catch(() => useToastStore.getState().show("Could not open this link"));
  return true;
}
