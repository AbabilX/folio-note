import { invoke } from "@tauri-apps/api/core";

export function saveExportBundle(title: string, markdown: string): Promise<boolean> {
  return invoke<boolean>("export_page_bundle", { title, markdown });
}
