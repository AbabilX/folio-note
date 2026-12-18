import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";

export interface AvailableUpdate {
  version: string;
  notes: string;
  downloadUrl: string;
  manualDownloadUrl: string;
  sha256: string;
  downloadSize: number;
}

export interface UpdateCheck {
  currentVersion: string;
  platform: string | null;
  update: AvailableUpdate | null;
}

interface DownloadProgress {
  downloaded: number;
  total: number;
}

export const updatesApi = {
  check: () => invoke<UpdateCheck>("check_for_update"),
  install: () => invoke<void>("install_update"),
  restart: () => invoke<void>("restart_to_update"),
  openLink: (link: string) => invoke<void>("open_web_link", { link }),
  onProgress: (handler: (progress: DownloadProgress) => void) =>
    listen<DownloadProgress>("update-progress", (event) => handler(event.payload)),
};
