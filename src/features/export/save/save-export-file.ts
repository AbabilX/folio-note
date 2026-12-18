import { invoke } from "@tauri-apps/api/core";

export function saveExportFile(bytes: Uint8Array, fileName: string): Promise<boolean> {
  return invoke<boolean>("export_save", bytes, {
    headers: { "x-file-name": encodeURIComponent(fileName) },
  });
}
