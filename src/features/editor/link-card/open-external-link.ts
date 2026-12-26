import { invoke } from "@tauri-apps/api/core";
import { useToastStore } from "../../../stores/toast-store";
import { webAddress } from "./web-address";

export function openExternalLink(href: string): boolean {
  const link = webAddress(href);
  if (!link) return false;
  invoke("open_web_link", { link }).catch(() => useToastStore.getState().show("Could not open this link in your browser"));
  return true;
}
